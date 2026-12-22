import { z } from 'zod';

export const SCHOOL_CLASSES = [
  'Nursery',
  'LKG',
  'UKG',
  '1st',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
] as const;

export type SchoolClass = (typeof SCHOOL_CLASSES)[number];
export type SchoolWing = 'PRE_PRIMARY' | 'PRIMARY' | 'MIDDLE_SECONDARY';

export const schoolClassSchema = z.enum(SCHOOL_CLASSES);
export const primaryClassSchema = schoolClassSchema;
export const sectionSchema = z.enum(['A', 'B', 'C']);

export function getWingForClass(className: string): SchoolWing {
  if (['Nursery', 'LKG', 'UKG'].includes(className)) return 'PRE_PRIMARY';
  if (['1st', '2nd', '3rd', '4th', '5th'].includes(className)) return 'PRIMARY';
  return 'MIDDLE_SECONDARY';
}

export const SUBJECTS_BY_WING: Record<SchoolWing, readonly string[]> = {
  PRE_PRIMARY: ['English', 'Hindi', 'Mathematics', 'Rhymes & Phonics', 'Art & Craft', 'General Knowledge', 'Physical Education'],
  PRIMARY: ['English', 'Hindi', 'Mathematics', 'EVS', 'General Knowledge', 'Computer Basics', 'Art & Craft', 'Physical Education'],
  MIDDLE_SECONDARY: ['English', 'Hindi', 'Sanskrit', 'Mathematics', 'Science', 'Social Science', 'Computer Applications', 'Physical Education'],
};
