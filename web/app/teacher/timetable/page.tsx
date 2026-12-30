'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import { Card, PageHeader } from '@/components/ui/Primitives';
import { TimetableBuilder } from '@/components/timetable/TimetableBuilder';

export default function TeacherTimetablePage() {
  const { isRoleFeatureEnabled } = useAuth();
  const canEditTimetable = isRoleFeatureEnabled('TEACHER', 'academics', 'timetableBuilder', {
    schoolModuleKey: 'exams',
    schoolFeatureKey: 'tab_exams_timetable',
  });

  return (
    <div>
      <PageHeader
        title="Class Timetable"
        description="Build and update the weekly period schedule for your assigned classes. Changes appear live in the Principal Dashboard."
      />
      {canEditTimetable ? (
        <TimetableBuilder mode="teacher" />
      ) : (
        <Card className="p-6 text-center text-xs text-[#52627A]">
          Class Timetable Builder is currently disabled by your school administrator in Template Studio.
        </Card>
      )}
    </div>
  );
}
