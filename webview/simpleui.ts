/* « Interface simple »: the same program, with only what a beginner needs. Nothing is removed from the projects, the search
 * (Ctrl+F, Ctrl+K) still finds everything. */
import { state } from './state';
import { toolbox } from './blocks';
import { board } from './boards';
import { t } from './i18n';

/** Blocks left out of the lists. */
const PRO_BLOCKS = new Set(`arduino_pin_mode arduino_digital_write arduino_pin_number arduino_button_var arduino_digital_read arduino_sequence arduino_sleep arduino_millis arduino_random_seed
chrono_start chrono_value timer_start timer_done timer_left arduino_tone arduino_no_tone serial_plot serial_text serial_number logic_ternary controls_for controls_flow_statements math_modulo math_single math_constrain math_trig
wifi_portal wifi_ip net_get net_json net_send now_start now_send now_on now_value now_text now_age ota_start
comp_led_pwm comp_pot_turn comp_servo_speed comp_rgb_mix comp_oled_draw comp_stepper comp_strip_rgb comp_mx_pixel comp_mx_anim comp_key_digit comp_tft_line comp_tft_pixel comp_tft_pattern comp_tft_gradient comp_tft_graph
comp_sd_csv comp_sd_delete comp_sd_exists comp_touch_xy comp_rfid_uid comp_bt_number comp_df_folder comp_df_cmd comp_ir_code comp_mpu_acc comp_seg7_dp comp_hx711_tare comp_enc_reset
comp_lcd_scroll comp_lcd_clear_line comp_lcd_icon comp_lcd_cursor comp_lcd_menu comp_scr_splash comp_scr_night comp_scr_text comp_scr_font comp_scr_transition comp_scr_chart comp_scr_blink comp_scr_message_off comp_scr_message_on comp_scr_ask comp_scr_ask_keys comp_scr_read comp_scr_log qr_wifi qr_page comp_scr_show comp_scr_sleep comp_scr_setting comp_scr_anim comp_scr_film comp_scr_symbol comp_scr_bgfx
comp_tm_anim comp_tm_clock comp_tm_bright comp_seg_draw comp_seg_anim comp_seg_chrono comp_seg_pause comp_seg_end comp_seg_time comp_seg_off comp_seg_set_num comp_seg_date comp_lcd_contrast comp_lcd_dim
comp_oled_pattern comp_oled_brightness comp_oled_pixel comp_oled_line comp_oled_graph`.split(/\s+/));
const PRO_CATS = new Set(['BIBLIO', 'LIBS', 'LISTES']);
state.hidden = (type) => state.simple && PRO_BLOCKS.has(type);

/** Menu entries left out (their French text). */
const PRO_MENUS = new Set(['Assistant de projet…', 'Versions précédentes…', 'Écrire dans le sketch', 'Ouvrir dans Wokwi', 'Ouvrir dans Tinkercad', 'Copier le montage pour Wokwi (diagram.json)', 'Tableau de bord (écran couleur)…', 'Ajouter une étiquette…', 'Ajouter un cadre…', 'Bibliothèque de composants…', 'Mesurer',
  'Sprites', 'Éditeur de page', 'Animations LCD', 'Caractères LCD', 'Mes polices', 'Machine à états…', 'Nouvelle fonction…', 'Blocs d’une bibliothèque…', 'Transformer du C++ en blocs…', 'Déboguer bloc par bloc (ESP32-S3, C3)', 'C++ à côté des blocs', 'Écrire en C++ (mode code)', 'Pas à pas', 'Vérifier l’écran tout seul…', 'Scénarios (enregistrer, rejouer)…', 'Enlever tous les points d’arrêt', 'Mémoire de la carte…',
  'Comparer carte et simulation…', 'Étalonner les capteurs…', 'Téléverser par Wi-Fi (ESP32)…', 'Bibliothèques Arduino…', 'Espace de travail', 'Câblage', 'Schéma']);
export function simpleMenu<T extends { label: string } | '-'>(items: T[]): T[] {
  if (!state.simple) return items;
  const kept = items.filter((i) => i === '-' || !PRO_MENUS.has((i as { label: string }).label));
  return kept.filter((i, k) => i !== '-' || (k > 0 && k < kept.length - 1 && kept[k - 1] !== '-')); // no line left alone
}
/** The list of the blocks for the chosen interface. */
export function currentToolbox(): any {
  if (!state.simple) return toolbox;
  const more = { kind: 'button', text: '⋯ ' + t('Tous les blocs (interface complète)'), callbackKey: 'FULLUI' };
  const contents = (toolbox as any).contents.filter((c: any) => !PRO_CATS.has(c.custom) && !/arduino_display_setup|test_egal/.test(JSON.stringify(c.contents ?? '')) && (!!board.esp || !/wifi_connect/.test(JSON.stringify(c.contents ?? ''))));
  return { ...toolbox, contents: contents.map((c: any) => {
    if (!c.contents) return c;
    const kept = c.contents.filter((b: any) => !PRO_BLOCKS.has(b.type));
    return { ...c, contents: kept.length < c.contents.length ? [...kept, more] : kept };
  }) };
}
