import { extractDocumentFields } from './document.structure';

describe('extractDocumentFields', () => {
  it('maps the recognized identity sample into typed fields', () => {
    const fields = extractDocumentFields(
      'identity',
      'FULL NAME: ALEX MORGAN\nDOCUMENT NO: DEMO-1042\nDATE OF BIRTH: 1992-06-15\nEXPIRY DATE: 2030-12-31',
    );
    expect(fields.map((field) => field.value)).toEqual([
      'ALEX MORGAN',
      'DEMO-1042',
      '1992-06-15',
      '2030-12-31',
    ]);
  });

  it('accepts separate label/value lines while leaving missing labels empty', () => {
    const fields = extractDocumentFields(
      'registration',
      'VIN:\nTEST1234567890123\nMAKE:\nMODEL: DELIVERY VAN',
    );
    expect(fields.map((field) => field.value)).toEqual([
      'TEST1234567890123',
      '',
      '',
      'DELIVERY VAN',
    ]);
  });
});
