/**
 * Os métodos que a biblioteca padrão do Rust tem, por tipo, para o simulador
 * da CC-SI004 separar o erro de digitação do método que só ele não tem.
 *
 * `lista.lenght()` é erro do programa, e o rustc o acusa com E0599. Já
 * `texto.split_terminator(',')` existe no Rust: se o simulador não o
 * implementou, acusar E0599 diria a quem estuda que o método não existe — e
 * ela procuraria o defeito no próprio código. O método desta lista que o
 * simulador não tem sai como limite do simulador, em português. É a decisão
 * do `MEMBROS_REAIS` das veredas de Dart, de Kotlin e de C#.
 *
 * A lista não precisa ser completa: um método real que falte aqui volta a ser
 * o E0599 de antes. Ela precisa não ter nome que o Rust não tem, e por isso só
 * entram nomes da documentação do std 1.97.
 */
export const MEMBROS_REAIS: Record<string, string[]> = {
  str: [
    'as_bytes', 'as_ptr', 'bytes', 'char_indices', 'chars', 'contains', 'encode_utf16', 'ends_with', 'eq_ignore_ascii_case',
    'escape_debug', 'escape_default', 'find', 'get', 'get_mut', 'is_ascii', 'is_char_boundary', 'is_empty', 'len', 'lines',
    'make_ascii_lowercase', 'make_ascii_uppercase', 'match_indices', 'matches', 'parse', 'repeat', 'replace', 'replacen',
    'rfind', 'rmatch_indices', 'rmatches', 'rsplit', 'rsplit_once', 'rsplit_terminator', 'rsplitn', 'split', 'split_ascii_whitespace',
    'split_at', 'split_at_mut', 'split_inclusive', 'split_once', 'split_terminator', 'split_whitespace', 'splitn', 'starts_with',
    'strip_prefix', 'strip_suffix', 'to_ascii_lowercase', 'to_ascii_uppercase', 'to_lowercase', 'to_owned', 'to_string',
    'to_uppercase', 'trim', 'trim_ascii', 'trim_end', 'trim_end_matches', 'trim_matches', 'trim_start', 'trim_start_matches',
  ],
  String: [
    'as_mut_str', 'as_str', 'capacity', 'clear', 'drain', 'extend', 'insert', 'insert_str', 'into_boxed_str', 'into_bytes',
    'is_empty', 'len', 'pop', 'push', 'push_str', 'remove', 'replace_range', 'reserve', 'retain', 'shrink_to_fit', 'split_off',
    'truncate', 'with_capacity',
  ],
  slice: [
    'binary_search', 'binary_search_by', 'binary_search_by_key', 'chunks', 'chunks_exact', 'clone_from_slice', 'concat', 'contains',
    'copy_from_slice', 'ends_with', 'fill', 'first', 'first_mut', 'get', 'get_mut', 'is_empty', 'iter', 'iter_mut', 'join', 'last',
    'last_mut', 'len', 'repeat', 'reverse', 'rotate_left', 'rotate_right', 'sort', 'sort_by', 'sort_by_key', 'sort_unstable',
    'sort_unstable_by', 'sort_unstable_by_key', 'split', 'split_at', 'split_at_mut', 'split_first', 'split_last', 'starts_with',
    'swap', 'to_vec', 'windows', 'rchunks', 'concat',
  ],
  Vec: [
    'append', 'as_mut_slice', 'as_slice', 'capacity', 'clear', 'dedup', 'dedup_by', 'dedup_by_key', 'drain', 'extend',
    'extend_from_slice', 'insert', 'into_boxed_slice', 'is_empty', 'len', 'pop', 'push', 'remove', 'reserve', 'resize',
    'resize_with', 'retain', 'retain_mut', 'shrink_to_fit', 'split_off', 'swap_remove', 'truncate', 'with_capacity', 'pop_if',
  ],
  Option: [
    'and', 'and_then', 'as_deref', 'as_deref_mut', 'as_mut', 'as_ref', 'cloned', 'copied', 'expect', 'filter', 'flatten',
    'get_or_insert', 'get_or_insert_with', 'insert', 'inspect', 'is_none', 'is_none_or', 'is_some', 'is_some_and', 'iter',
    'iter_mut', 'map', 'map_or', 'map_or_else', 'ok_or', 'ok_or_else', 'or', 'or_else', 'replace', 'take', 'take_if', 'unwrap',
    'unwrap_or', 'unwrap_or_default', 'unwrap_or_else', 'unzip', 'xor', 'zip',
  ],
  Result: [
    'and', 'and_then', 'as_deref', 'as_mut', 'as_ref', 'cloned', 'copied', 'err', 'expect', 'expect_err', 'inspect', 'inspect_err',
    'is_err', 'is_err_and', 'is_ok', 'is_ok_and', 'iter', 'map', 'map_err', 'map_or', 'map_or_else', 'ok', 'or', 'or_else',
    'unwrap', 'unwrap_err', 'unwrap_or', 'unwrap_or_default', 'unwrap_or_else',
  ],
  HashMap: [
    'clear', 'contains_key', 'drain', 'entry', 'extend', 'get', 'get_key_value', 'get_mut', 'insert', 'into_keys', 'into_values',
    'is_empty', 'iter', 'iter_mut', 'keys', 'len', 'remove', 'remove_entry', 'retain', 'values', 'values_mut', 'with_capacity',
  ],
  BTreeMap: [
    'clear', 'contains_key', 'entry', 'extend', 'first_key_value', 'get', 'get_key_value', 'get_mut', 'insert', 'into_keys',
    'into_values', 'is_empty', 'iter', 'iter_mut', 'keys', 'last_key_value', 'len', 'pop_first', 'pop_last', 'range', 'remove',
    'retain', 'values', 'values_mut',
  ],
  HashSet: [
    'clear', 'contains', 'difference', 'drain', 'extend', 'get', 'insert', 'intersection', 'is_disjoint', 'is_empty', 'is_subset',
    'is_superset', 'iter', 'len', 'remove', 'retain', 'symmetric_difference', 'take', 'union',
  ],
  Iter: [
    'all', 'any', 'by_ref', 'chain', 'cloned', 'collect', 'copied', 'count', 'cycle', 'enumerate', 'filter', 'filter_map', 'find',
    'find_map', 'flat_map', 'flatten', 'fold', 'for_each', 'fuse', 'inspect', 'last', 'map', 'map_while', 'max', 'max_by',
    'max_by_key', 'min', 'min_by', 'min_by_key', 'next', 'nth', 'partition', 'peekable', 'position', 'product', 'reduce', 'rev',
    'rposition', 'scan', 'skip', 'skip_while', 'step_by', 'sum', 'take', 'take_while', 'try_fold', 'unzip', 'zip', 'is_sorted',
  ],
};
MEMBROS_REAIS.BTreeSet = MEMBROS_REAIS.HashSet;

/** O tipo pelo nome que o rustc escreve, sem os argumentos: `Vec<i32>` é `Vec`, `&str` é `str`, `[i32]` é `slice`. */
export function cabecaDoTipo(nome: string): string {
  const n = nome.replace(/^&(mut )?/, '').trim();
  if (n.startsWith('[')) return 'slice';
  return n.replace(/<.*$/, '');
}
