import { pgTable, uuid, text, timestamp ,pgEnum} from 'drizzle-orm/pg-core';


export const jobsState=pgEnum('job_status_enum',[
    'SUBMITTED',
    'RUNNABLE',
    'RUNNING',
    'SUCCEEDED',
    'FAILED'
])
export const jobsStateValues=jobsState.enumValues;
export const jobsTable = pgTable('jobs', {
    id: uuid().primaryKey().defaultRandom(),
    image: text().notNull(),
    cmd: text().default(null),
    containerId: text('container_id'),
    state: jobsState().default('SUBMITTED').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull()
});