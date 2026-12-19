import { createFeature, createReducer, on } from '@ngrx/store';
import { UiActions } from './ui.actions';

export interface UiState {
  activeSection: string;
  mobileMenuOpen: boolean;
}

const initialState: UiState = {
  activeSection: 'home',
  mobileMenuOpen: false,
};

export const uiFeature = createFeature({
  name: 'ui',
  reducer: createReducer(
    initialState,
    on(UiActions.setActiveSection, (state, { section }) => ({
      ...state,
      activeSection: section,
    })),
    on(UiActions.toggleMobileMenu, (state) => ({
      ...state,
      mobileMenuOpen: !state.mobileMenuOpen,
    })),
    on(UiActions.closeMobileMenu, (state) => ({
      ...state,
      mobileMenuOpen: false,
    })),
  ),
});

export const {
  name: uiFeatureName,
  reducer: uiReducer,
  selectUiState,
  selectActiveSection,
  selectMobileMenuOpen,
} = uiFeature;
