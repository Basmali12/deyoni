import {cronJobs} from 'convex/server';
import {internal} from './_generated/api';
const crons=cronJobs();
crons.interval('recover receipt queues',{minutes:1},internal.receipts.recover,{});
export default crons;
