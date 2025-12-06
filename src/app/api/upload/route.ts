import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import {
  addUploadedFile,
  createConversation,
  getConversation,
} from '@/lib/database';

// PDF text extraction using pdf-parse (CommonJS)
async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    // Use require for CommonJS module
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(buffer);
    return data.text;
  } catch (error) {
    console.error('PDF extraction error:', error);
    return '';
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    let conversationId = formData.get('conversationId') as string | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ['application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Only PDF files are allowed' },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size exceeds 10MB limit' },
        { status: 400 }
      );
    }

    // Create conversation if needed
    if (!conversationId) {
      conversationId = uuidv4();
      createConversation(conversationId, `Document Review: ${file.name}`);
    } else {
      // Verify conversation exists
      const conv = getConversation(conversationId);
      if (!conv) {
        return NextResponse.json(
          { error: 'Conversation not found' },
          { status: 404 }
        );
      }
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'uploads');
    await mkdir(uploadsDir, { recursive: true });

    // Generate unique filename
    const fileId = uuidv4();
    const ext = path.extname(file.name);
    const storedName = `${fileId}${ext}`;
    const filePath = path.join(uploadsDir, storedName);

    // Convert file to buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Extract text from PDF
    let extractedText = '';
    if (file.type === 'application/pdf') {
      extractedText = await extractPdfText(buffer);
    }

    // Save file record to database
    addUploadedFile(
      fileId,
      conversationId,
      file.name,
      storedName,
      filePath,
      file.size,
      file.type,
      extractedText
    );

    return NextResponse.json({
      success: true,
      conversationId,
      file: {
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type,
        hasExtractedText: !!extractedText,
        textPreview: extractedText.substring(0, 200) + (extractedText.length > 200 ? '...' : ''),
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to upload file' },
      { status: 500 }
    );
  }
}
