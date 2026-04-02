# mini-kubernetes

A mini Kubernetes clone built with Node.js — implements job scheduling, container runtime, and watcher reconciler loop using BullMQ, PostgreSQL, and Docker.

## 💡 Why I Built This

I wanted to understand how Kubernetes actually works under the hood — not just use it, but build it. So I implemented the core concepts from scratch: a scheduler, a container runtime interface, and a watcher reconciler loop. Now concepts like control loops, state machines, and pessimistic locking actually make sense to me.

## 🏗️ Architecture
```
POST /job (API)
      ↓
DB: state = SUBMITTED
      ↓  every 2s
Worker 1 (Dispatcher): SUBMITTED → RUNNABLE
      ↓  every 5s
Worker 2 (CRI Scheduler): RUNNABLE → pull image → start container → RUNNING
      ↓  every 10s
Worker 3 (Watcher): check container → if exited → remove → SUCCEEDED
```

## ⚙️ Tech Stack

- **Node.js + Express** — REST API
- **PostgreSQL + Drizzle ORM** — job state storage
- **BullMQ + Redis** — queue and scheduler
- **Dockerode** — Docker container management

## 🚀 How to Run

### Prerequisites
- Node.js
- Docker Desktop
- Redis

### 1. Clone the repo
```bash
git clone https://github.com/annasmir2/mini-kubernetes.git
cd mini-kubernetes
```

### 2. Set up environment variables
Create a `.env` file:
```
DATABASE_URL=postgresql://user:password@localhost:5432/mini_kubernetes
```

### 3. Start PostgreSQL and Redis
```bash
docker-compose up -d
```

### 4. Run DB migrations
```bash
npm run db:migrate
```

### 5. Start the API server
```bash
npm run dev
```

### 6. Start the scheduler workers
```bash
npm run worker
```

## 📬 API Usage

### Submit a job
```bash
POST http://localhost:8000/job
Content-Type: application/json

{
  "image": "nginx",
  "cmd": null
}
```

Response:
```json
{ "jobId": "uuid-here" }
```

## 📊 Job States

| State | Description |
|-------|-------------|
| `SUBMITTED` | Job received via API |
| `RUNNABLE` | Picked up by dispatcher, ready to run |
| `RUNNING` | Container is running |
| `SUCCEEDED` | Container exited, cleaned up |
| `FAILED` | Something went wrong |

## 🧠 Key Concepts Learned

- How Kubernetes **scheduler**, **controller manager**, and **kubelet** work together
- **Pessimistic locking** with `FOR UPDATE SKIP LOCKED` to prevent duplicate scheduling
- **State machine** design for job lifecycle management
- **Reconciler/watcher loop** to sync desired state with actual state
- **Container runtime interface (CRI)** — pulling images and starting containers programmatically
