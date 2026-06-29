const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { Document, Packer, Paragraph, HeadingLevel, TextRun } = require('docx');

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'storage', 'documents');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

/** Generates a PDF transcript of a chat session (Q&A, steps, formulas). */
async function generatePdf({ chat, messages }) {
  return new Promise((resolve, reject) => {
    const fileName = `${chat._id}-${Date.now()}.pdf`;
    const filePath = path.join(OUTPUT_DIR, fileName);
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fontSize(20).text(chat.title || 'Mathematical AI Session', { underline: true });
    doc.moveDown();

    messages.forEach((m) => {
      doc
        .fontSize(12)
        .fillColor(m.sender === 'user' ? '#1d4ed8' : '#111827')
        .text(`${m.sender === 'user' ? 'You' : 'Mathematical AI'}:`, { continued: false });
      doc.fontSize(11).fillColor('#000000').text(m.content || '');
      if (m.meta?.steps?.length) {
        doc.moveDown(0.3);
        m.meta.steps.forEach((step, i) => doc.text(`  ${i + 1}. ${step}`));
      }
      doc.moveDown();
    });

    doc.end();
    stream.on('finish', () => resolve({ filePath, fileName }));
    stream.on('error', reject);
  });
}

/** Generates a DOCX transcript of a chat session. */
async function generateDocx({ chat, messages }) {
  const fileName = `${chat._id}-${Date.now()}.docx`;
  const filePath = path.join(OUTPUT_DIR, fileName);

  const children = [
    new Paragraph({ text: chat.title || 'Mathematical AI Session', heading: HeadingLevel.TITLE }),
  ];

  messages.forEach((m) => {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: m.sender === 'user' ? 'You: ' : 'Mathematical AI: ', bold: true }),
          new TextRun({ text: m.content || '' }),
        ],
      })
    );
    (m.meta?.steps || []).forEach((step, i) => {
      children.push(new Paragraph({ text: `  ${i + 1}. ${step}` }));
    });
  });

  const doc = new Document({ sections: [{ children }] });
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(filePath, buffer);
  return { filePath, fileName };
}

module.exports = { generatePdf, generateDocx, OUTPUT_DIR };
