// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import type {AppTheme} from './types.js';

/**
 * One device-wide appearance preference in both local and Dashboard server
 * modes. Neither mode creates its own independent theme preference.
 */
export function themeSettingsHtml(theme:AppTheme):string{
  return `<section class="card"><div class="section-title"><h2>Darstellung</h2></div>
    <label class="field" for="preferred-theme">Farbschema<select id="preferred-theme">
      <option value="system" ${theme==='system'?'selected':''}>Systemeinstellung (automatisch)</option>
      <option value="light" ${theme==='light'?'selected':''}>Hell</option>
      <option value="dark" ${theme==='dark'?'selected':''}>Dunkel</option>
    </select></label>
    <p class="muted small">Bei „Systemeinstellung“ folgt FieLanzen dem Android- oder Browser-Farbschema. Die Auswahl gilt für beide Datenquellen auf diesem Gerät.</p>
  </section>`;
}
