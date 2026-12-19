import { InspectionService } from './inspection.service';

describe('InspectionService', () => {
  it('applies reviewed document fields offline, synchronizes them and resets them on client change', () => {
    const service = new InspectionService();
    const states: Array<{ count: number; pending: boolean; canComplete: boolean }> = [];
    const subscription = service.viewModel$.subscribe((state) => {
      states.push({
        count: state.documents.length,
        pending: state.documentsPending,
        canComplete: state.canComplete,
      });
    });
    service.toggleConnection();
    service.applyDocument('identity', [{ key: 'name', label: 'Full name', value: 'Alex Morgan' }]);
    expect(states.at(-1)).toEqual({ count: 1, pending: true, canComplete: false });
    service.toggleConnection();
    expect(states.at(-1)).toEqual({ count: 1, pending: false, canComplete: true });
    service.selectClient('fleet');
    expect(states.at(-1)).toEqual({ count: 0, pending: false, canComplete: false });
    subscription.unsubscribe();
  });
  it('queues offline findings, synchronizes on reconnect and completes the report', () => {
    const service = new InspectionService();
    const states: boolean[] = [];
    const subscription = service.viewModel$.subscribe((state) => {
      states.push(state.canComplete);
      if (state.complete) expect(state.pendingCount).toBe(0);
    });
    service.toggleConnection();
    service.saveFinding('Front bumper', 'Scratch');
    service.complete();
    service.toggleConnection();
    service.complete();
    expect(states).toEqual([false, false, false, true, false]);
    subscription.unsubscribe();
  });

  it('resets inspection data when a different client is selected and preserves connection state', () => {
    const service = new InspectionService();
    service.toggleConnection();
    service.saveFinding('Left door', 'Dent');
    service.updateField('Collection station', 'Hamburg');
    service.selectClient('fleet');
    const subscription = service.viewModel$.subscribe((state) => {
      expect(state.client).toBe('fleet');
      expect(state.workflow.title).toBe('Fleet return');
      expect(state.findings).toEqual([]);
      expect(state.fieldValues).toEqual({});
      expect(state.online).toBe(false);
    });
    subscription.unsubscribe();
  });

  it('saves tire details, copies specifications without overwriting other tread measurements, and syncs offline', () => {
    const service = new InspectionService();
    service.toggleConnection();
    service.saveTire(
      '1-Left outer',
      {
        manufacturer: 'Continental',
        size: '225/45 R17 94W',
        season: 'Winter',
        treadDepth: 4.5,
      },
      true,
    );
    let latest = false;
    const subscription = service.viewModel$.subscribe((state) => {
      latest = state.tires.pending;
      expect(state.tires.axles[0].tires[0].details?.treadDepth).toBe(4.5);
      expect(state.tires.axles[0].tires[1].details?.manufacturer).toBe('Continental');
      expect(state.tires.axles[0].tires[1].details?.treadDepth).toBe(6);
    });
    expect(latest).toBe(true);
    service.toggleConnection();
    expect(latest).toBe(false);
    subscription.unsubscribe();
  });

  it('supports twin tires, additional axles and extras, and resets inventory on client change', () => {
    const service = new InspectionService();
    service.toggleTwinTires(1);
    service.addAxle();
    service.addExtraTire('Spare');
    let dimensions: number[] = [];
    const subscription = service.viewModel$.subscribe((state) => {
      dimensions = [
        state.tires.axles.length,
        state.tires.axles[0].tires.length,
        state.tires.extras.length,
      ];
    });
    expect(dimensions).toEqual([3, 4, 1]);
    service.toggleTwinTires(1);
    expect(dimensions).toEqual([3, 2, 1]);
    service.selectClient('fleet');
    expect(dimensions).toEqual([2, 2, 0]);
    subscription.unsubscribe();
  });
});
