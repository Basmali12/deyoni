import {cronJobs} from 'convex/server';
import {internal} from './_generated/api';
const crons=cronJobs();
crons.interval('recover receipt queues',{minutes:1},internal.receipts.recover,{});
crons.interval('expire payment requests',{hours:1},internal.customerPortal.expireRequests,{});
crons.interval('recover purchase notifications',{minutes:1},internal.push.recover,{});
crons.interval('clean purchase notifications',{hours:24},internal.push.cleanup,{});
export default crons;
