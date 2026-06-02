import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import AppDataSource from '../data-source';
import { Banks } from '../Entity/Banks';
import { Branches } from '../Entity/Branches';

type CsvRow = Record<string, string>;

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === ',' && !inQuotes) {
      out.push(current);
      current = '';
      continue;
    }

    current += ch;
  }

  out.push(current);
  return out.map((v) => v.trim());
}

function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toUpperCase();
}

function rowToObject(headers: string[], values: string[]): CsvRow {
  const row: CsvRow = {};
  for (let i = 0; i < headers.length; i += 1) {
    row[headers[i]] = (values[i] ?? '').trim();
  }
  return row;
}

function sanitizeMicr(micr: string): string | undefined {
  const value = micr.trim();
  if (!value) {
    return undefined;
  }
  return value.length > 9 ? value.slice(0, 9) : value;
}

function normalizeText(value: string, fallback: string): string {
  const normalized = value.trim();
  return normalized || fallback;
}

async function main(): Promise<void> {
  const csvArg = process.argv[2] || '../../ifsc.csv';
  const csvPath = path.resolve(process.cwd(), csvArg);

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV file not found: ${csvPath}`);
  }

  await AppDataSource.initialize();
  const bankRepo = AppDataSource.getRepository(Banks);
  const branchRepo = AppDataSource.getRepository(Branches);

  const bankIdByCode = new Map<string, string>();
  const branchBatchByIfsc = new Map<string, Partial<Branches>>();

  let headers: string[] | null = null;
  let processed = 0;
  let skipped = 0;
  let imported = 0;

  async function ensureBank(bankCode: string, bankName: string): Promise<string> {
    const cached = bankIdByCode.get(bankCode);
    if (cached) {
      return cached;
    }

    let bank = await bankRepo.findOne({ where: { code: bankCode } });
    if (!bank) {
      bank = bankRepo.create({
        code: bankCode,
        name: bankName,
        branches: 0,
        active: true,
      });
      bank = await bankRepo.save(bank);
    }

    bankIdByCode.set(bankCode, bank.id);
    return bank.id;
  }

  async function flushBranches(): Promise<void> {
    if (branchBatchByIfsc.size === 0) {
      return;
    }
    const batchRows = Array.from(branchBatchByIfsc.values());
    await branchRepo.upsert(batchRows, ['ifsc']);
    imported += batchRows.length;
    branchBatchByIfsc.clear();
  }

  const reader = readline.createInterface({
    input: fs.createReadStream(csvPath),
    crlfDelay: Infinity,
  });

  for await (const rawLine of reader) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    if (!headers) {
      headers = parseCsvLine(line).map(normalizeHeader);
      continue;
    }

    const values = parseCsvLine(line);
    const row = rowToObject(headers, values);

    const ifsc = row.IFSC?.toUpperCase();
    if (!ifsc || ifsc.length < 4) {
      skipped += 1;
      continue;
    }

    const bankCode = ifsc.substring(0, 4);
    const bankName = normalizeText(row.BANK || '', bankCode).toUpperCase();
    const branchName = normalizeText(row.BRANCH || '', 'UNKNOWN BRANCH');
    const city = normalizeText(row.CITY || row.CENTRE || row.DISTRICT || '', 'NA');
    const state = normalizeText(row.STATE || '', 'NA');
    const address = normalizeText(row.ADDRESS || '', 'NA');
    const micr = sanitizeMicr(row.MICR || '');

    const bankId = await ensureBank(bankCode, bankName);

    branchBatchByIfsc.set(ifsc, {
      bankId,
      branch: branchName,
      ifsc,
      address,
      micr,
      city,
      state,
      active: true,
    });

    processed += 1;
    if (branchBatchByIfsc.size >= 1000) {
      await flushBranches();
      if (processed % 10000 === 0) {
        console.log(`[IFSC Import] Processed ${processed} rows so far...`);
      }
    }
  }

  await flushBranches();

  await AppDataSource.query(`
    UPDATE banks b
    SET branches = s.cnt
    FROM (
      SELECT bank_id, COUNT(*)::int AS cnt
      FROM branches
      WHERE active = true
      GROUP BY bank_id
    ) s
    WHERE b.id = s.bank_id
  `);

  await AppDataSource.query(`
    UPDATE banks b
    SET branches = 0
    WHERE NOT EXISTS (
      SELECT 1 FROM branches br WHERE br.bank_id = b.id AND br.active = true
    )
  `);

  console.log('[IFSC Import] Completed.');
  console.log(`[IFSC Import] CSV Path: ${csvPath}`);
  console.log(`[IFSC Import] Rows processed: ${processed}`);
  console.log(`[IFSC Import] Rows skipped: ${skipped}`);
  console.log(`[IFSC Import] Branch rows upserted: ${imported}`);
}

main()
  .catch((err) => {
    console.error('[IFSC Import] Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });
