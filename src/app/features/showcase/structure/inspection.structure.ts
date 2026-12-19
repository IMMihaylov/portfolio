export type ClientType = 'logistics' | 'fleet' | 'assessment';
export type DeviceType = 'desktop' | 'tablet' | 'phone';
export type VehiclePart = 'Front bumper' | 'Left door' | 'Rear bumper';
export type DamageType = 'Scratch' | 'Dent' | 'Crack';

export interface ClientWorkflow {
  label: string;
  title: string;
  description: string;
  fields: readonly string[];
  action: string;
  accent: string;
}

export const CLIENT_WORKFLOWS: Record<ClientType, ClientWorkflow> = {
  logistics: {
    label: 'Logistics',
    title: 'Vehicle handover',
    description: 'Document condition at collection and delivery.',
    fields: ['Collection station', 'Delivery confirmation'],
    action: 'Complete handover',
    accent: '#126b60',
  },
  fleet: {
    label: 'Fleet',
    title: 'Fleet return',
    description: 'Capture wear and prepare the vehicle for its next assignment.',
    fields: ['Return location', 'Repair review'],
    action: 'Complete return',
    accent: '#416498',
  },
  assessment: {
    label: 'Assessment',
    title: 'Condition report',
    description: 'Record component-level findings for technical assessment.',
    fields: ['Inspection location', 'Assessment reference'],
    action: 'Complete assessment',
    accent: '#92632b',
  },
};

export const VEHICLE_PARTS: readonly VehiclePart[] = ['Front bumper', 'Left door', 'Rear bumper'];
export const DAMAGE_TYPES: readonly DamageType[] = ['Scratch', 'Dent', 'Crack'];
