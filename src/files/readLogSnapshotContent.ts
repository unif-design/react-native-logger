import { utf8ByteLength } from '../formatting/utf8ByteLength';
import type { LogRecordFilter } from '../types';
import type { LogSnapshotContent } from './types';

export function readLogSnapshotContent(
  text: string,
  recordBytes: number,
  include?: LogRecordFilter,
): LogSnapshotContent {
  const lines = text.split('\n');
  let corruptedLines = lines.pop() ? 1 : 0;
  const valid: string[] = [];
  for (const line of lines) {
    let record: unknown;
    try {
      record = JSON.parse(line);
    } catch {
      corruptedLines++;
      continue;
    }
    const bytes = utf8ByteLength(line + '\n');
    if (
      !record ||
      typeof record !== 'object' ||
      Array.isArray(record) ||
      bytes > recordBytes
    ) {
      corruptedLines++;
      continue;
    }
    // 筛选与解析分开，回调失败不能被算成日志损坏或生成部分结果。
    if (include) {
      const timestamp =
        'timestamp' in record && typeof record.timestamp === 'string'
          ? record.timestamp
          : '';
      const level =
        'level' in record && typeof record.level === 'string'
          ? record.level
          : '';
      if (include(timestamp, level, bytes) !== true) continue;
    }
    valid.push(line + '\n');
  }
  return { text: valid.join(''), corruptedLines };
}
