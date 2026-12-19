export type DocumentType = 'identity' | 'registration' | 'work-order';

interface DocumentField {
  key: string;
  label: string;
  aliases: readonly string[];
}

interface DocumentSample {
  title: string;
  description: string;
  image: string;
  fields: readonly DocumentField[];
}

export interface ExtractedField {
  key: string;
  label: string;
  value: string;
}

export interface ScannedDocument {
  type: DocumentType;
  fields: readonly ExtractedField[];
  pending: boolean;
}

export const DOCUMENT_SAMPLES: Record<DocumentType, DocumentSample> = {
  identity: {
    title: 'Identity card',
    description: 'Capture identity details for a handover or customer record.',
    image: 'document-samples/identity.png',
    fields: [
      { key: 'name', label: 'Full name', aliases: ['FULL NAME', 'NAME'] },
      {
        key: 'documentNo',
        label: 'Document number',
        aliases: ['DOCUMENT NO', 'DOCUMENT NUMBER', 'ID NUMBER'],
      },
      { key: 'birthDate', label: 'Date of birth', aliases: ['DATE OF BIRTH', 'BIRTH DATE', 'DOB'] },
      {
        key: 'expiryDate',
        label: 'Expiry date',
        aliases: ['EXPIRY DATE', 'EXPIRATION DATE', 'VALID UNTIL'],
      },
    ],
  },
  registration: {
    title: 'Vehicle registration',
    description: 'Populate vehicle identifiers from registration documents.',
    image: 'document-samples/registration.png',
    fields: [
      { key: 'vin', label: 'VIN', aliases: ['VIN', 'VEHICLE IDENTIFICATION NUMBER', 'CHASSIS NO'] },
      {
        key: 'plate',
        label: 'License plate',
        aliases: ['LICENSE PLATE', 'REGISTRATION NUMBER', 'NUMBER PLATE'],
      },
      { key: 'make', label: 'Make', aliases: ['MAKE', 'MANUFACTURER'] },
      { key: 'model', label: 'Model', aliases: ['MODEL', 'VEHICLE MODEL'] },
    ],
  },
  'work-order': {
    title: 'Work order',
    description: 'Transfer service and logistics details into a structured workflow.',
    image: 'document-samples/work-order.png',
    fields: [
      {
        key: 'orderNo',
        label: 'Order number',
        aliases: ['ORDER NO', 'ORDER NUMBER', 'WORK ORDER NO'],
      },
      { key: 'vehicle', label: 'Vehicle', aliases: ['VEHICLE', 'VEHICLE NAME'] },
      { key: 'odometer', label: 'Odometer', aliases: ['ODOMETER', 'MILEAGE'] },
      { key: 'location', label: 'Location', aliases: ['LOCATION', 'STATION'] },
    ],
  },
};

export function extractDocumentFields(type: DocumentType, text: string): ExtractedField[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const fields = DOCUMENT_SAMPLES[type].fields;
  const allAliases = fields.flatMap((field) => field.aliases);
  const matchesLabel = (line: string, alias: string): boolean =>
    line.toUpperCase().startsWith(alias + ':') ||
    line.toUpperCase().startsWith(alias + ' ') ||
    line.toUpperCase() === alias;

  return fields.map((field) => {
    const aliases = [...field.aliases].sort((a, b) => b.length - a.length);
    let value = '';
    for (const [index, line] of lines.entries()) {
      const match = aliases.find((alias) => matchesLabel(line, alias));
      if (!match) continue;
      value = line
        .slice(match.length)
        .replace(/^\s*[:\-]\s*/, '')
        .trim();
      const nextLine = lines[index + 1];
      if (!value && nextLine && !allAliases.some((alias) => matchesLabel(nextLine, alias))) {
        value = nextLine;
      }
      if (value) break;
    }
    return { key: field.key, label: field.label, value };
  });
}
