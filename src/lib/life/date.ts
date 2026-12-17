import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfWeek,
} from "date-fns";
import { uz } from "date-fns/locale";
import { TOTAL_DAYS } from "@/lib/life/constants";

export function todayISO(now = new Date()): string {
  return format(now, "yyyy-MM-dd");
}

export function parseDay(iso: string): Date {
  return parseISO(iso);
}

export function addISO(iso: string, days: number): string {
  return format(addDays(parseISO(iso), days), "yyyy-MM-dd");
}

export function formatLong(iso: string): string {
  return format(parseISO(iso), "d-MMMM, EEEE", { locale: uz });
}

export function formatShort(iso: string): string {
  return format(parseISO(iso), "d-MMM", { locale: uz });
}

export function formatMonth(iso: string): string {
  return format(parseISO(iso), "LLLL yyyy", { locale: uz });
}

export function formatStamp(ts: number): string {
  return format(new Date(ts), "d-MMM, HH:mm", { locale: uz });
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function dayNumber(dayOne: string, now = new Date()): number {
  if (!dayOne) return 0;
  return differenceInCalendarDays(now, parseISO(dayOne)) + 1;
}

export function yearIndex(dayOne: string, now = new Date()): number {
  const n = dayNumber(dayOne, now);
  if (n <= 0) return 0;
  return Math.min(14, Math.floor((n - 1) / 365));
}

export function progressPct(dayOne: string, now = new Date()): number {
  const n = dayNumber(dayOne, now);
  if (n <= 0) return 0;
  return Math.min(100, Math.round((n / TOTAL_DAYS) * 1000) / 10);
}

export function greeting(name: string, now = new Date()): string {
  const hour = now.getHours();
  const hello = hour < 11 ? "Xayrli tong" : hour < 17 ? "Xayrli kun" : "Xayrli kech";
  return name ? `${hello}, ${name}` : hello;
}

export function weekStartISO(iso: string): string {
  return format(startOfWeek(parseISO(iso), { weekStartsOn: 1 }), "yyyy-MM-dd");
}

export function deadlineLabel(iso: string | null, now = new Date()): string | null {
  if (!iso) return null;
  const days = differenceInCalendarDays(parseISO(iso), now);
  if (days === 0) return "Bugun";
  if (days === 1) return "Ertaga";
  if (days > 1) return `${days} kun qoldi`;
  return `${Math.abs(days)} kun kechikkan`;
}

export function daysInMonthSoFar(now = new Date()): number {
  return now.getDate();
}
