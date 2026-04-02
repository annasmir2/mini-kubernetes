import express from "express";
import { db } from "./db/index.js";
import { jobsTable } from "./db/schema.js";

const app = express();
const port = 8000;
app.use(express.json());
app.get("/", (req, res) => {
  return res.json({ message: "Server is up and running" });
});

app.post("/job", async (req, res) => {
  const { image, cmd = null} = req.body;
  const insertDB = await db.insert(jobsTable).values({ image, cmd }).returning({
    id: jobsTable.id,
  });
   return res.json({ jobId: insertDB[0].id }); 
});

app.listen(port, () => {
  console.log(`Server is running on ${port}`);
});
