import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';
import yaml from 'js-yaml';

export async function GET() {
  try {
    const yamlPath = join(process.cwd(), 'swagger.yaml');
    const fileContents = readFileSync(yamlPath, 'utf8');
    const swaggerSpec = yaml.load(fileContents);
    return NextResponse.json(swaggerSpec);
  } catch (error) {
    console.error('Error loading swagger.yaml:', error);
    return NextResponse.json({ error: 'Failed to load Swagger specification' }, { status: 500 });
  }
}
