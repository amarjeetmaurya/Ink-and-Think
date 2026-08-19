import fs from 'node:fs/promises';
import path from 'node:path';

// Define the root folder where all JSON databases live
const DATA_DIR = path.join(process.cwd(), 'data');

/**
 * Reads a JSON database file.
 * If the file doesn't exist, returns the provided default value.
 */
export async function readDb<T>(filename: string, defaultValue: T): Promise<T> {
  const filePath = path.join(DATA_DIR, filename);
  try {
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data) as T;
  } catch (error) {
    // If file doesn't exist (ENOENT), return default value
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return defaultValue;
    }
    throw error;
  }
}

/**
 * Overwrites/writes a JSON database file atomically.
 */
export async function writeDb<T>(filename: string, data: T): Promise<void> {
  const filePath = path.join(DATA_DIR, filename);
  // Ensure the data directory exists before writing
  await fs.mkdir(DATA_DIR, { recursive: true });

  // Convert object to formatted JSON string and write
  const jsonString = JSON.stringify(data, null, 2);
  await fs.writeFile(filePath, jsonString, 'utf-8');
}
