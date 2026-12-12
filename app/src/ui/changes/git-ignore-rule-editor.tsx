import * as React from 'react'
import type { IGitIgnoreRule } from '../../lib/git/gitignore'
import { Button } from '../lib/button'
import { TextBox } from '../lib/text-box'

interface IGitIgnoreRuleEditorProps {
  readonly rule: IGitIgnoreRule | null
  readonly disabled: boolean
  readonly onSave: (
    rule: IGitIgnoreRule | null,
    pattern: string | null
  ) => Promise<void>
  readonly onCancel: () => void
}

export function GitIgnoreRuleEditor({
  rule,
  disabled,
  onSave,
  onCancel,
}: IGitIgnoreRuleEditorProps) {
  const [pattern, setPattern] = React.useState(rule?.pattern ?? '')
  const [saving, setSaving] = React.useState(false)
  const canSave =
    !disabled &&
    !saving &&
    pattern !== rule?.pattern &&
    pattern.trim() !== '' &&
    !pattern.startsWith('#')

  const save = React.useCallback(
    async (replacement: string | null) => {
      setSaving(true)
      try {
        await onSave(rule, replacement)
      } finally {
        setSaving(false)
      }
    },
    [onSave, rule]
  )
  const onSubmit = React.useCallback(
    (event: React.FormEvent) => {
      event.preventDefault()
      if (canSave) {
        save(pattern)
      }
    },
    [canSave, save, pattern]
  )
  const onRemove = React.useCallback(() => save(null), [save])

  return (
    <div className="panel ignored-changes blankslate">
      <form className="gitignore-rule-editor" onSubmit={onSubmit}>
        <h2>
          {rule === null
            ? 'Add .gitignore rule'
            : `Edit .gitignore rule on line ${rule.line}`}
        </h2>
        <p>
          Rules apply to untracked files in this repository. Use a path, a
          folder such as <code>build/</code>, or a pattern such as{' '}
          <code>*.log</code>. Start with <code>!</code> to make an exception.
        </p>
        <TextBox
          label="Pattern"
          value={pattern}
          onValueChanged={setPattern}
          placeholder="*.log"
          disabled={disabled || saving}
          spellcheck={false}
        />
        <div className="rule-actions">
          <Button type="submit" disabled={!canSave}>
            {rule === null ? 'Add rule' : 'Save changes'}
          </Button>
          {rule === null ? (
            <Button onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
          ) : (
            <Button onClick={onRemove} disabled={disabled || saving}>
              Remove from .gitignore
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
