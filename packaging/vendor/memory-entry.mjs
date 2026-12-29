// SPDX-License-Identifier: AGPL-3.0-or-later
// Recovered original browser bundle entry; verify with packaging/vendor/verify-bundles.sh.
import {defineScheduler, dateChrono, schedulerDesiredRetentionMiddleware,
 schedulerStatsMiddleware, schedulerScheduledDaysMiddleware, schedulerLearningStepsMiddleware,
 schedulerMaximumIntervalMiddleware, schedulerMonotonicIntervalMiddleware} from 'ts-fsrs';
import {FSRS7Model,FSRS7_DEFAULT_WEIGHTS} from 'ts-fsrs/models/fsrs-7';
const scheduler=defineScheduler({model:FSRS7Model,chrono:dateChrono})
 .use(schedulerDesiredRetentionMiddleware,schedulerStatsMiddleware,
   schedulerScheduledDaysMiddleware,schedulerLearningStepsMiddleware,
   schedulerMaximumIntervalMiddleware,schedulerMonotonicIntervalMiddleware)
 .create({config:{weights:FSRS7_DEFAULT_WEIGHTS,fractionalDays:true,
   desiredRetention:0.9,enableShortTerm:true,allowModelOverride:true,
   learningSteps:['10m'],relearningSteps:['10m'],maximumInterval:120}});
export function next(m,grade,t){
 const now=new Date(t);
 const card=scheduler.newCard({now,cardId:'guida'});
 if(m)Object.assign(card,{stability:m[0],stabilityFast:m[1],difficulty:m[2],
   lastReviewAt:new Date(m[3]),dueAt:new Date(m[4]),state:m[5],reps:m[6],lapses:m[7],
   scheduledDays:(m[4]-m[3])/86400000,learningStep:0,
   scheduleStatus:m[5]===2?'review':'learning'});
 const {card:c}=scheduler.review({card,grade,now});
 return [c.stability,c.stabilityFast,c.difficulty,t,+c.dueAt,c.state,c.reps,c.lapses];
}
