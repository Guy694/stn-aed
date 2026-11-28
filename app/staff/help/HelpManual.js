'use client';

import { ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { EmptyState } from '@/app/components/ui/empty-state';
import { Field, Input } from '@/app/components/ui/field';
import { Notice } from '@/app/components/ui/notice';
import { SectionTitle } from '@/app/components/ui/section-title';
import { groupTopics } from '@/app/lib/help/manual';

const normalize = (text) => text.normalize('NFC').toLocaleLowerCase('th');

export default function HelpManual({ topics }) {
  const [query, setQuery] = useState('');
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  const matches = topics.filter(({ title, summary, steps, keywords = [] }) => {
    const text = normalize([title, summary, ...steps, ...keywords].join(' '));
    return words.every((word) => text.includes(word));
  });

  return (
    <div className="space-y-6">
      <Field label="ค้นหาในคู่มือ" htmlFor="manual-search" className="max-w-md" >
        <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="เช่น แจ้งปัญหา หรือ พิกัด" />
      </Field>
      <p role="status" className="sr-only" data-help-screen-only>พบ {matches.length} หัวข้อ</p>
      {matches.length === 0 && (
        <div data-help-screen-only>
          <EmptyState icon={Search} title="ไม่พบหัวข้อ" description="ลองค้นหาด้วยคำอื่นหรือกลับไปดูทุกหัวข้อ"
            action={<Button variant="outline" onClick={() => setQuery('')}>ล้างการค้นหา</Button>} />
        </div>
      )}
      {groupTopics(topics).map(({ id, label, topics: group }) => (
        <section key={id} aria-labelledby={`manual-${id}`} data-manual-filtered={!group.some((topic) => matches.includes(topic)) || undefined}>
          <SectionTitle id={`manual-${id}`}>{label}</SectionTitle>
          <div className="space-y-2">
            {group.map((topic) => (
              <details key={topic.id} id={topic.id} data-manual-filtered={!matches.includes(topic) || undefined} className="group surface">
                <summary className="flex min-h-10 cursor-pointer list-none items-start justify-between gap-3 rounded-xl p-4 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 break-words">
                    <span className="block font-semibold text-brand">{topic.title}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{topic.summary}</span>
                  </span>
                  <ChevronDown aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand group-open:rotate-180" />
                </summary>
                <div data-help-topic-body className="space-y-3 break-words border-t border-border px-4 py-4">
                  <ol className="list-decimal space-y-1.5 pl-6">
                    {topic.steps.map((text) => <li key={text}>{text}</li>)}
                  </ol>
                  {topic.tips && <Notice title="คำแนะนำ">{topic.tips}</Notice>}
                  {topic.warnings && <Notice tone="warning" title="ข้อควรระวัง">{topic.warnings}</Notice>}
                  <Button href={topic.link.href} variant="outline" prefetch={false} className="max-w-full whitespace-normal text-left">
                    ไปที่เมนูนี้: {topic.link.label}
                  </Button>
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
