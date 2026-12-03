import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import {
  exerciseSummary,
  normalizeName,
  searchCatalog,
  useExerciseCatalog,
  type CatalogExercise,
} from '../services/exerciseCatalog';

interface ExerciseNameInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Chamado ao escolher uma sugestão da base de exercícios */
  onPick?: (exercise: CatalogExercise) => void;
  /** Teclas que a lista de sugestões não usou (ex: Enter para salvar) */
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  id?: string;
  placeholder?: string;
  autoFocus?: boolean;
  /** Seleciona o texto ao focar (ex: nome padrão "Novo Exercício", para digitar por cima) */
  selectOnFocus?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * Campo de nome de exercício com sugestões da base de exercícios.
 * O nome continua livre: as sugestões só ajudam a achar o nome certo
 * (e, com ele, o passo a passo e os músculos trabalhados).
 *
 * Acessível por teclado e leitor de tela: padrão "combobox" com lista de
 * opções, setas para navegar, Enter para escolher e Esc para fechar.
 */
export function ExerciseNameInput({
  value, onChange, onPick, onKeyDown, id, placeholder, autoFocus, selectOnFocus, className, 'aria-label': ariaLabel,
}: ExerciseNameInputProps) {
  const catalog = useExerciseCatalog();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const suggestions = useMemo(() => {
    if (normalizeName(value).length < 2) return [];
    const found = searchCatalog(catalog, value, 6);
    // Já escolheu exatamente este exercício: não precisa sugerir de novo
    if (found.length === 1 && normalizeName(found[0].nome) === normalizeName(value)) return [];
    return found;
  }, [catalog, value]);

  const showList = open && suggestions.length > 0;

  const pick = (exercise: CatalogExercise) => {
    onChange(exercise.nome);
    onPick?.(exercise);
    setOpen(false);
    setActive(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (showList) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive(index => (index + 1) % suggestions.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive(index => (index <= 0 ? suggestions.length - 1 : index - 1));
        return;
      }
      if (event.key === 'Enter' && active >= 0) {
        event.preventDefault();
        pick(suggestions[active]);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }
    }
    onKeyDown?.(event);
  };

  return (
    <div>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={event => { onChange(event.target.value); setOpen(true); setActive(-1); }}
        onFocus={event => {
          setOpen(true);
          if (selectOnFocus) event.target.select();
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        className={className}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Sugestões da base de exercícios"
          className="mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] py-1 shadow-xl"
        >
          {suggestions.map((exercise, index) => (
            <li
              key={exercise.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // mousedown em vez de click: o campo não perde o foco antes da escolha
              onMouseDown={event => { event.preventDefault(); pick(exercise); }}
              // mousemove e não mouseenter: quando a lista abre, o modal se
              // recentra e uma sugestão passa por baixo do ponteiro parado. Só
              // destaca (e deixa o Enter escolher) se a pessoa mexeu o mouse.
              onMouseMove={() => { if (active !== index) setActive(index); }}
              className={`min-h-11 px-3 py-2 cursor-pointer flex flex-col justify-center ${
                index === active ? 'bg-[var(--accent-soft)]' : ''
              }`}
            >
              <span className="text-sm font-medium text-[var(--text)] leading-snug">{exercise.nome}</span>
              <span className="text-[11px] text-[var(--text-2)]">{exerciseSummary(exercise)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
