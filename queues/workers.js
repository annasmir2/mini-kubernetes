import { Worker } from "bullmq";
import { db } from "../db/index.js";
import { jobsTable, jobsStateValues } from "../db/schema.js";
import { eq, inArray, sql } from "drizzle-orm";
import Docker from "dockerode";

const docker = new Docker({ socketPath: "//./pipe/docker_engine" });

function pullImage(image) {
  return new Promise(async (res) => {
    const stream = await docker.pull(image);
    docker.modem.followProgress(stream, () => {
      res();
    });
  });
}
export const jobDispatchWokrer = new Worker(
  "job-dispatcher",
  async () => {
    console.log(`Checking for jobs submitted`);
    await db.transaction(async (tx) => {
      const stmt = sql`
  Select id from ${jobsTable} where ${jobsTable.state} = ${jobsStateValues[0]}
  Order by ${jobsTable.createdAt} ASC
  FOR UPDATE SKIP LOCKED LIMIT 5`;

      const result = await tx.execute(stmt);
      const jobIds = result.rows.map((e) => e.id);
      console.log(`Job Ids in Submitted found ${jobIds.length}`, jobIds);
      if (jobIds.length > 0) {
        console.log(`Moving ${jobIds.length} to the runnable state`);
      }
      await tx
        .update(jobsTable)
        .set({ state: "RUNNABLE" })
        .where(inArray(jobsTable.id, jobIds));
    });
  },
  {
    connection: {
      host: "127.0.0.1",
      port: 6379,
    },
  },
);

export const jobcriWoker = new Worker(
  "job-cri-scheduler",
  async () => {
    await db.transaction(
      async (tx) => {
        const stmt = sql`
    Select id from ${jobsTable} where ${jobsTable.state} = ${jobsStateValues[1]}
    Order by ${jobsTable.createdAt} ASC
    FOR UPDATE SKIP LOCKED LIMIT 1`;

        const result = await tx.execute(stmt);
        const jobIds = result.rows.map((e) => e.id);
        console.log(`Job Ids in Runnable found ${jobIds.length}`, jobIds);
        if (jobIds.length > 0) {
          console.log(`Moving ${jobIds.length} to the runnable state`);
        }
        for (const jobId of jobIds) {
          const [job] = await db
            .select()
            .from(jobsTable)
            .where(eq(jobsTable.id, jobId));
          const checkImage = await docker.listImages({
            filters: {
              reference: [`${job.image}:latest`],
            },
          });
          console.log(`Check image found ${checkImage}`);
          if (!checkImage || checkImage.length === 0) {
            console.log(`Pulling Image ${job.image}:latest`);
            await pullImage(`${job.image}:latest`);
          }
          const container = await docker.createContainer({
            Image: `${job.image}:latest`,
            Tty: false,
            HostConfig: { AutoRemove: false },
            Cmd: job.cmd ?? undefined,
          });

          await container.start();
          console.log(`Container is Running`);
          await tx
            .update(jobsTable)
            .set({ state: "RUNNING", containerId: container.id })
            .where(eq(jobsTable.id, job.id));
        }
      },
      { accessMode: "read write", isolationLevel: "read committed" },
    );
  },
  {
    connection: {
      host: "127.0.0.1",
      port: 6379,
    },
  },
);

export const jobWatcherSch = new Worker(
  "job-watcher-worker",
  async () => {
    await db.transaction(
      async (tx) => {
        const stmt = sql`
    Select id from ${jobsTable} where ${jobsTable.state} = ${jobsStateValues[2]}
    Order by ${jobsTable.createdAt} ASC
    FOR UPDATE SKIP LOCKED LIMIT 1`;

        const result = await tx.execute(stmt);
        const jobIds = result.rows.map((e) => e.id);
        for (const jobId of jobIds) {
          const [job] = await db
            .select()
            .from(jobsTable)
            .where(eq(jobsTable.id, jobId));

          if (job.containerId) {
            const conatiner = await docker.getContainer(job.containerId);
            const containerStatus = await conatiner.inspect();
            console.log("Status", containerStatus.State.Status);
            if (containerStatus.State.Status === "exited") {
              await tx
                .update(jobsTable)
                .set({ state: "SUCCEEDED", containerId: null })
                .where(eq(jobsTable.id, jobId));
              await conatiner.remove();
            }
          }
        }
      },
      { accessMode: "read write", isolationLevel: "read committed" },
    );
  },
  {
    connection: {
      host: "127.0.0.1",
      port: 6379,
    },
  },
);
