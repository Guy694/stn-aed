'use client';

import { Compass, Printer } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { startGuidedTour } from '@/app/lib/help/tour-events';

export function HelpTourButton() {
  return <Button onClick={startGuidedTour}><Compass aria-hidden="true" />แนะนำการใช้งาน</Button>;
}

export default function PrintButton() {
  return <Button variant="outline" onClick={() => window.print()}><Printer aria-hidden="true" />พิมพ์คู่มือ</Button>;
}
