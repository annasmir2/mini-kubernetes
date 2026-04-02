import {
  jobCriScheduler,
  jobDispatchScheduler,
  jobWatcher,
} from "./queues/queues.js";
import { jobDispatchWokrer, jobcriWoker,jobWatcherSch } from "./queues/workers.js";

async function init() {
  Promise.all([
    jobDispatchScheduler.upsertJobScheduler("job-dispatch-scheduler", {
      every: 2 * 1000,
    }),
    jobCriScheduler.upsertJobScheduler("job-cri-scheduler", {
      every: 5 * 1000,
    }),
    jobWatcher.upsertJobScheduler("job-watcher-worker", {
      every: 10 * 1000,
    }),
  ]);
}

init();
