/**
 * Os ícones do `Icons` do Flutter que a plataforma desenha.
 *
 * É a única lista: a biblioteca em Dart (`bibliotecasFlutter.ts`) monta a
 * classe `Icons` a partir dela, e a tela desenha cada um pelo índice. Duas
 * listas — uma para o compilador aceitar o nome, outra para a tela achar o
 * desenho — discordariam no primeiro ícone novo, e o `Icons.hiking` passaria
 * pelo compilador para virar um quadrado vazio no celular.
 *
 * O número do ícone (`codePoint`) é o índice somado a 0xe000, e não o do
 * Material Icons: ninguém na vereda escreve nem imprime esse número.
 */
export const ICONES_DO_FLUTTER = [
  'add', 'remove', 'delete', 'edit', 'home', 'person', 'people', 'group', 'star', 'star_border',
  'favorite', 'favorite_border', 'settings', 'search', 'check', 'check_circle', 'close', 'arrow_back',
  'arrow_forward', 'chevron_right', 'info', 'warning', 'error', 'refresh', 'save', 'menu', 'list',
  'grid_view', 'calendar_today', 'event', 'flag', 'emoji_events', 'local_fire_department', 'map',
  'location_on', 'phone', 'email', 'camera_alt', 'image', 'wifi_off', 'cloud_off', 'school', 'book',
  'celebration', 'timer', 'play_arrow', 'pause', 'stop', 'thumb_up', 'more_vert', 'share',
  'notifications', 'lock', 'visibility', 'park', 'forest', 'hiking', 'explore', 'directions_bus',
  'restaurant', 'music_note', 'sports_soccer', 'pets', 'military_tech', 'workspace_premium',
  'light_mode', 'dark_mode', 'rotate_right', 'phone_android', 'add_circle', 'remove_circle', 'logout',
] as const;

export type IconeDoFlutter = (typeof ICONES_DO_FLUTTER)[number];

export const PRIMEIRO_CODIGO_DE_ICONE = 0xe000;
