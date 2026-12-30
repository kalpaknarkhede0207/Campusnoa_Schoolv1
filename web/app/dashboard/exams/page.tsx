'use client';

import React from 'react';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { PageHeader } from '@/components/ui/Primitives';
import { TimetableBuilder } from '@/components/timetable/TimetableBuilder';
import { EXAM_TABS } from './_tabs';

export default function TimetablePage() {
  return (
    <div>
      <PageHeader
        title="Weekly Class Timetable"
        description="View timetables created by teachers, or add and edit periods for any class."
      />
      <SectionTabs tabs={EXAM_TABS} />
      <TimetableBuilder mode="principal" />
    </div>
  );
}
