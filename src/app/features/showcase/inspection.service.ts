import { Injectable } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
import {
  CLIENT_WORKFLOWS,
  ClientType,
  DamageType,
  VehiclePart,
} from './structure/inspection.structure';
import {
  createAxle,
  createTire,
  createTireInventory,
  Tire,
  TireDetails,
  TireInventory,
} from './structure/tire.structure';
import { DocumentType, ExtractedField, ScannedDocument } from './structure/document.structure';

interface Finding {
  part: VehiclePart;
  type: DamageType;
  pending: boolean;
}

interface InspectionState {
  client: ClientType;
  online: boolean;
  findings: readonly Finding[];
  fieldValues: Readonly<Record<string, string>>;
  complete: boolean;
  tires: TireInventory;
  documents: readonly ScannedDocument[];
}

function createInspection(client: ClientType = 'logistics', online = true): InspectionState {
  return {
    client,
    online,
    findings: [],
    fieldValues: {},
    complete: false,
    tires: createTireInventory(),
    documents: [],
  };
}

@Injectable()
export class InspectionService {
  private readonly state = new BehaviorSubject<InspectionState>(createInspection());

  readonly viewModel$ = this.state.pipe(
    map((state) => ({
      ...state,
      workflow: CLIENT_WORKFLOWS[state.client],
      pendingCount: state.findings.filter((finding) => finding.pending).length,
      documentsPending: state.documents.some((document) => document.pending),
      canComplete:
        state.online &&
        (state.findings.length > 0 || state.tires.modified || state.documents.length > 0) &&
        !state.complete,
    })),
  );

  selectClient(client: ClientType): void {
    const state = this.state.value;
    if (client !== state.client) this.state.next(createInspection(client, state.online));
  }

  saveFinding(part: VehiclePart, type: DamageType): void {
    const state = this.state.value;
    if (state.complete) return;
    const finding = { part, type, pending: !state.online };
    this.state.next({
      ...state,
      findings: [...state.findings.filter((item) => item.part !== part), finding],
    });
  }

  toggleConnection(): void {
    const state = this.state.value;
    const online = !state.online;
    this.state.next({
      ...state,
      online,
      findings: online
        ? state.findings.map((finding) => ({ ...finding, pending: false }))
        : state.findings,
      tires: online ? { ...state.tires, pending: false } : state.tires,
      documents: online
        ? state.documents.map((document) => ({ ...document, pending: false }))
        : state.documents,
    });
  }

  updateField(field: string, value: string): void {
    const state = this.state.value;
    if (state.complete || !CLIENT_WORKFLOWS[state.client].fields.includes(field)) return;
    this.state.next({ ...state, fieldValues: { ...state.fieldValues, [field]: value } });
  }

  complete(): void {
    const state = this.state.value;
    if (
      state.complete ||
      !state.online ||
      (!state.findings.length && !state.tires.modified && !state.documents.length)
    )
      return;
    this.state.next({ ...state, complete: true });
  }

  applyDocument(type: DocumentType, fields: readonly ExtractedField[]): void {
    const state = this.state.value;
    if (state.complete || !fields.some((field) => field.value.trim())) return;
    const document: ScannedDocument = {
      type,
      fields: fields.map((field) => ({ ...field, value: field.value.trim() })),
      pending: !state.online,
    };
    this.state.next({
      ...state,
      documents: [...state.documents.filter((item) => item.type !== type), document],
    });
  }
  saveTire(id: string, details: TireDetails, copyToAxle = false): void {
    this.updateTires((inventory) => {
      const axle = inventory.axles.find((item) => item.tires.some((tire) => tire.id === id));
      if (!axle && !inventory.extras.some((tire) => tire.id === id)) return inventory;
      const update = (tire: Tire): Tire => {
        if (tire.id === id) return { ...tire, details };
        if (copyToAxle && axle?.tires.some((item) => item.id === tire.id)) {
          return { ...tire, details: { ...details, treadDepth: tire.details?.treadDepth ?? null } };
        }
        return tire;
      };
      return {
        ...inventory,
        axles: inventory.axles.map((item) => ({ ...item, tires: item.tires.map(update) })),
        extras: inventory.extras.map(update),
      };
    });
  }

  addAxle(): void {
    this.updateTires((inventory) => {
      if (inventory.axles.length >= 6) return inventory;
      const id = Math.max(...inventory.axles.map((axle) => axle.id)) + 1;
      return { ...inventory, axles: [...inventory.axles, createAxle(id)] };
    });
  }

  removeAxle(id: number): void {
    this.updateTires((inventory) =>
      inventory.axles.length <= 2 || !inventory.axles.some((axle) => axle.id === id)
        ? inventory
        : { ...inventory, axles: inventory.axles.filter((axle) => axle.id !== id) },
    );
  }

  toggleTwinTires(id: number): void {
    this.updateTires((inventory) => {
      const axle = inventory.axles.find((item) => item.id === id);
      if (!axle) return inventory;
      const tires =
        axle.tires.length === 4
          ? axle.tires.filter((tire) => !tire.position.includes('inner'))
          : [
              axle.tires[0],
              createTire(id, 'Left inner'),
              createTire(id, 'Right inner'),
              axle.tires[1],
            ];
      return {
        ...inventory,
        axles: inventory.axles.map((item) => (item.id === id ? { ...item, tires } : item)),
      };
    });
  }

  addExtraTire(position: 'Spare' | 'Additional'): void {
    this.updateTires((inventory) => {
      if (inventory.extras.length >= 6) return inventory;
      let index = 1;
      while (inventory.extras.some((tire) => tire.id === 'extra-' + index)) index++;
      return {
        ...inventory,
        extras: [...inventory.extras, { id: 'extra-' + index, position, details: null }],
      };
    });
  }

  removeExtraTire(id: string): void {
    this.updateTires((inventory) =>
      inventory.extras.some((tire) => tire.id === id)
        ? { ...inventory, extras: inventory.extras.filter((tire) => tire.id !== id) }
        : inventory,
    );
  }

  private updateTires(update: (inventory: TireInventory) => TireInventory): void {
    const state = this.state.value;
    if (state.complete) return;
    const tires = update(state.tires);
    if (tires === state.tires) return;
    this.state.next({ ...state, tires: { ...tires, modified: true, pending: !state.online } });
  }
  reset(): void {
    const { client, online } = this.state.value;
    this.state.next(createInspection(client, online));
  }
}
