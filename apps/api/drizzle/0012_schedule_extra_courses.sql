CREATE TABLE "schedule_extra_courses" (
	"schedule_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "schedule_extra_courses_schedule_id_course_id_pk" PRIMARY KEY("schedule_id","course_id")
);
--> statement-breakpoint
ALTER TABLE "schedule_extra_courses" ADD CONSTRAINT "schedule_extra_courses_schedule_id_schedules_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."schedules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_extra_courses" ADD CONSTRAINT "schedule_extra_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;