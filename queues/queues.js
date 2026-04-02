import{ Queue} from 'bullmq';


export const jobDispatchScheduler= new Queue('job-dispatcher');
export const jobCriScheduler= new Queue('job-cri-scheduler');
export const jobWatcher=new Queue('job-watcher-worker');