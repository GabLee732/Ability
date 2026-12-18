import type { DetailedDigest, PlaylistResource } from '../types/ability';
import { synthesizeStudyGuide, type StructuredStudyGuide } from './studyGuideSynthesizer';

export interface SubtitleCue {
  start: number;
  duration: number;
  original: string;
  translated: string;
}

interface PdfLine {
  text: string;
  kind: 'title' | 'meta' | 'h1' | 'h2' | 'body' | 'bullet' | 'spacer';
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split('');
  const lines: string[] = [];
  let current = '';
  for (const ch of words) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * Assemble a valid multi-page binary PDF from JPEG data URLs (A4: 595 x 842 pt).
 */
function buildPdfBlobFromJpegs(jpegDataUrls: string[], pageW: number, pageH: number): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteLen = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteLen += bytes.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLen += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const n = jpegDataUrls.length;
  // Object IDs: 1 = Catalog, 2 = Pages, per page i (0..n-1): Page=3+i*3, Contents=4+i*3, Image=5+i*3
  const pageIds: number[] = [];
  for (let i = 0; i < n; i++) pageIds.push(3 + i * 3);

  // 1: Catalog
  offsets.push(byteLen);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(byteLen);
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${n} >>\nendobj\n`);

  const pdfW = 595.28;
  const pdfH = 841.89;

  for (let i = 0; i < n; i++) {
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imgObjId = 5 + i * 3;

    // Decode base64 JPEG
    const base64 = jpegDataUrls[i].split(',')[1] || '';
    const binStr = atob(base64);
    const imgBytes = new Uint8Array(binStr.length);
    for (let j = 0; j < binStr.length; j++) imgBytes[j] = binStr.charCodeAt(j);

    // Page object
    offsets.push(byteLen);
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfW} ${pdfH}] /Resources << /XObject << /Im${i} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    // Content stream
    const streamStr = `q\n${pdfW} 0 0 ${pdfH} 0 0 cm\n/Im${i} Do\nQ\n`;
    offsets.push(byteLen);
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`
    );

    // Image XObject
    offsets.push(byteLen);
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pageW} /Height ${pageH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefOffset = byteLen;
  const totalObjs = 2 + n * 3 + 1;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (const off of offsets) {
    pushStr(`${String(off).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const merged = new Uint8Array(byteLen);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }
  return new Blob([merged], { type: 'application/pdf' });
}

export interface AiStudyGuideOverride extends StructuredStudyGuide {
  overview?: string;
  keyTakeaways?: string[];
  practicePrompt?: string;
}

export function generateStudyGuidePdf(
  resource: PlaylistResource,
  digest: DetailedDigest,
  subtitleCues: SubtitleCue[],
  aiGuideOverride?: AiStudyGuideOverride | null
): { blob: Blob; pageCount: number } {
  const guide = aiGuideOverride ?? synthesizeStudyGuide(resource, digest, subtitleCues);
  const overviewText = aiGuideOverride?.overview || digest.overview;
  const takeawaysList =
    aiGuideOverride?.keyTakeaways && aiGuideOverride.keyTakeaways.length > 0
      ? aiGuideOverride.keyTakeaways
      : digest.keyTakeaways;
  const practiceText = aiGuideOverride?.practicePrompt || digest.practicePrompt;
  const lines: PdfLine[] = [];

  lines.push({ text: `능력 (Ability) · 심층 학습 개념·이론·실전 가이드북`, kind: 'meta' });
  lines.push({ text: resource.title, kind: 'title' });
  lines.push({
    text: `출처: ${resource.creator} · 난이도: ${resource.difficulty} · 학습 시간: ${resource.durationMinutes}분 · 원문: ${resource.url}`,
    kind: 'meta',
  });
  lines.push({ text: '', kind: 'spacer' });

  lines.push({ text: '1. 학습 목표 및 전체 개요', kind: 'h1' });
  lines.push({ text: overviewText, kind: 'body' });
  lines.push({ text: '', kind: 'spacer' });

  lines.push({ text: '2. 핵심 개념 및 용어 정리 (Key Concepts)', kind: 'h1' });
  for (const c of guide.concepts) {
    lines.push({ text: `[${c.timestamp}] ${c.term}`, kind: 'h2' });
    lines.push({ text: c.definition, kind: 'body' });
  }
  lines.push({ text: '', kind: 'spacer' });

  lines.push({ text: '3. 핵심 이론 및 작동 원리 (Core Theory & Mechanism)', kind: 'h1' });
  for (const t of guide.theories) {
    lines.push({ text: `• [${t.timestamp}] ${t.explanation}`, kind: 'bullet' });
  }
  lines.push({ text: '', kind: 'spacer' });

  lines.push({ text: '4. 단계별 진행 방식 & 프로세스 (Step-by-Step Workflow)', kind: 'h1' });
  for (const step of guide.workflowSteps) {
    lines.push({
      text: `Step ${step.stepNumber} (${step.timestamp}) — ${step.detail}`,
      kind: 'bullet',
    });
  }
  lines.push({ text: '', kind: 'spacer' });

  lines.push({ text: '5. 실전 사용법 · 활용 사례 & 실무 포인트', kind: 'h1' });
  for (const u of guide.practicalUsages) {
    lines.push({ text: `• [${u.timestamp}] ${u.detail}`, kind: 'bullet' });
  }
  for (const point of takeawaysList) {
    lines.push({ text: `✓ 핵심 포인트: ${point}`, kind: 'bullet' });
  }
  lines.push({ text: `실습 과제: ${practiceText}`, kind: 'h2' });
  lines.push({ text: '', kind: 'spacer' });

  lines.push({ text: '6. 자가 점검 복습 퀴즈 & 정답 가이드', kind: 'h1' });
  guide.reviewQuestions.forEach((q, idx) => {
    lines.push({ text: `Q${idx + 1}. ${q.question}`, kind: 'h2' });
    lines.push({ text: `정답/해설 힌트: ${q.hint}`, kind: 'body' });
  });
  lines.push({ text: '', kind: 'spacer' });

  lines.push({ text: '7. 구간별 전체 내용 상세 정리 (참고 아카이브)', kind: 'h1' });
  for (const ch of digest.chapters) {
    lines.push({ text: `[${ch.time}] ${ch.title}`, kind: 'h2' });
    lines.push({ text: ch.content, kind: 'body' });
  }
  if (subtitleCues.length > 0) {
    let blockStart = subtitleCues[0].start;
    let blockSentences: string[] = [];
    for (let i = 0; i < subtitleCues.length; i++) {
      const c = subtitleCues[i];
      blockSentences.push(c.translated || c.original);
      const isLast = i === subtitleCues.length - 1;
      const nextDiff = !isLast ? subtitleCues[i + 1].start - blockStart : 0;
      if (isLast || nextDiff >= 90 || blockSentences.length >= 10) {
        const blockEnd = c.start + c.duration;
        lines.push({
          text: `[${formatTime(blockStart)} ~ ${formatTime(blockEnd)}] 전체 내용 정리`,
          kind: 'h2',
        });
        lines.push({ text: blockSentences.join(' '), kind: 'body' });
        if (!isLast) {
          blockStart = subtitleCues[i + 1].start;
          blockSentences = [];
        }
      }
    }
  }

  if (resource.note?.trim() || resource.qaHistory.length > 0) {
    lines.push({ text: '', kind: 'spacer' });
    lines.push({ text: '8. 내 학습 메모 및 AI 튜터 Q&A', kind: 'h1' });
    if (resource.note?.trim()) {
      lines.push({ text: `학습 메모: ${resource.note.trim()}`, kind: 'body' });
    }
    for (const qa of resource.qaHistory) {
      lines.push({ text: `Q. ${qa.question}`, kind: 'h2' });
      lines.push({ text: `A. ${qa.answer}`, kind: 'body' });
    }
  }

  // Render paginated A4 canvases (1240 x 1754 px @ 150dpi)
  const pageW = 1240;
  const pageH = 1754;
  const marginX = 92;
  const marginTop = 96;
  const marginBottom = 96;
  const maxWidth = pageW - marginX * 2;

  const jpegs: string[] = [];
  let canvas = document.createElement('canvas');
  canvas.width = pageW;
  canvas.height = pageH;
  let ctx = canvas.getContext('2d')!;

  const initPage = (pageNum: number) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageW, pageH);
    // Subtle top accent bar
    ctx.fillStyle = '#121212';
    ctx.fillRect(0, 0, pageW, 14);
    ctx.fillStyle = '#2CFF05';
    ctx.fillRect(0, 0, 260, 14);
    // Page footer
    ctx.fillStyle = '#777777';
    ctx.font = '500 20px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(`능력 (Ability) 학습 정리본 · Page ${pageNum}`, marginX, pageH - 44);
  };

  let pageNum = 1;
  initPage(pageNum);
  let y = marginTop;

  const nextPage = () => {
    jpegs.push(canvas.toDataURL('image/jpeg', 0.92));
    pageNum++;
    canvas = document.createElement('canvas');
    canvas.width = pageW;
    canvas.height = pageH;
    ctx = canvas.getContext('2d')!;
    initPage(pageNum);
    y = marginTop;
  };

  for (const item of lines) {
    if (item.kind === 'spacer') {
      y += 22;
      continue;
    }

    let font = '400 24px Pretendard, "Malgun Gothic", sans-serif';
    let color = '#222222';
    let lineHeight = 38;
    let extraTop = 0;

    if (item.kind === 'title') {
      font = '800 40px Pretendard, "Malgun Gothic", sans-serif';
      color = '#111111';
      lineHeight = 54;
      extraTop = 6;
    } else if (item.kind === 'meta') {
      font = '600 20px Pretendard, "Malgun Gothic", sans-serif';
      color = '#555555';
      lineHeight = 30;
    } else if (item.kind === 'h1') {
      font = '800 30px Pretendard, "Malgun Gothic", sans-serif';
      color = '#111111';
      lineHeight = 44;
      extraTop = 14;
    } else if (item.kind === 'h2') {
      font = '700 24px Pretendard, "Malgun Gothic", sans-serif';
      color = '#5b0099';
      lineHeight = 36;
      extraTop = 10;
    } else if (item.kind === 'bullet') {
      font = '500 23px Pretendard, "Malgun Gothic", sans-serif';
      color = '#1f1f1f';
      lineHeight = 36;
    }

    y += extraTop;
    ctx.font = font;
    ctx.fillStyle = color;
    const wrapped = wrapText(ctx, item.text, maxWidth);

    for (const wLine of wrapped) {
      if (y + lineHeight > pageH - marginBottom) {
        nextPage();
        ctx.font = font;
        ctx.fillStyle = color;
      }
      ctx.fillText(wLine, marginX, y);
      y += lineHeight;
    }
  }

  jpegs.push(canvas.toDataURL('image/jpeg', 0.92));

  return {
    blob: buildPdfBlobFromJpegs(jpegs, pageW, pageH),
    pageCount: jpegs.length,
  };
}
