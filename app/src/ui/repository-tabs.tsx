import * as React from 'react'
import classNames from 'classnames'
import { Repository, ILocalRepositoryState } from '../models/repository'
import { CloningRepository } from '../models/cloning-repository'
import { Octicon, iconForRepository } from './octicons'
import * as octicons from './octicons/octicons.generated'
import { TooltippedContent } from './lib/tooltipped-content'

interface IRepositoryTabsProps {
  readonly repositories: ReadonlyArray<Repository | CloningRepository>
  readonly selectedRepositoryID: number | undefined
  readonly localRepositoryStateLookup: ReadonlyMap<
    number,
    ILocalRepositoryState
  >
  readonly appIsFocused: boolean
  readonly onSelect: (repository: Repository | CloningRepository) => void
  readonly onClose: (repositoryID: number) => void
  readonly onRefresh: () => Promise<void>
}

/** The open repositories, with independent close controls and changed-file counts. */
export function RepositoryTabs({
  repositories,
  selectedRepositoryID,
  localRepositoryStateLookup,
  appIsFocused,
  onSelect,
  onClose,
  onRefresh,
}: IRepositoryTabsProps) {
  const buttons = React.useRef(new Map<number, HTMLButtonElement>())
  const hasRepositories = repositories.length > 0
  const hasInactiveRepositories = repositories.some(
    repository =>
      repository instanceof Repository &&
      repository.id !== selectedRepositoryID &&
      !repository.missing
  )

  React.useEffect(() => {
    if (!appIsFocused || !hasInactiveRepositories) {
      return
    }

    // Schedule after the previous refresh finishes so large repositories never
    // accumulate overlapping status reads. Unmount/focus loss stops the loop.
    let stopped = false
    let timeout: number | undefined
    const refresh = async () => {
      await onRefresh()
      if (!stopped) {
        timeout = window.setTimeout(refresh, 5000)
      }
    }
    refresh()
    return () => {
      stopped = true
      window.clearTimeout(timeout)
    }
  }, [appIsFocused, hasInactiveRepositories, onRefresh])

  React.useEffect(() => {
    if (selectedRepositoryID !== undefined) {
      buttons.current.get(selectedRepositoryID)?.scrollIntoView?.({
        block: 'nearest',
        inline: 'nearest',
      })
    }
  }, [selectedRepositoryID])

  const closeTab = React.useCallback(
    (index: number) => {
      const repository = repositories[index]
      const remaining = repositories.filter(r => r.id !== repository.id)
      const next =
        repository.id === selectedRepositoryID
          ? remaining[Math.min(index, remaining.length - 1)]
          : remaining.find(r => r.id === selectedRepositoryID)
      onClose(repository.id)
      if (next !== undefined) {
        buttons.current.get(next.id)?.focus()
      }
    },
    [repositories, selectedRepositoryID, onClose]
  )

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent, index: number) => {
      let nextIndex: number
      switch (event.key) {
        case 'ArrowLeft':
          nextIndex = (index + repositories.length - 1) % repositories.length
          break
        case 'ArrowRight':
          nextIndex = (index + 1) % repositories.length
          break
        case 'Home':
          nextIndex = 0
          break
        case 'End':
          nextIndex = repositories.length - 1
          break
        case 'Delete':
          event.preventDefault()
          closeTab(index)
          return
        default:
          return
      }
      event.preventDefault()
      const repository = repositories[nextIndex]
      buttons.current.get(repository.id)?.focus()
      onSelect(repository)
    },
    [repositories, onSelect, closeTab]
  )

  const onButtonRef = React.useCallback(
    (repositoryID: number, button: HTMLButtonElement | null) => {
      if (button === null) {
        buttons.current.delete(repositoryID)
      } else {
        buttons.current.set(repositoryID, button)
      }
    },
    []
  )

  if (!hasRepositories) {
    return null
  }

  return (
    <div
      className="repository-tabs"
      role="tablist"
      aria-label="Open repositories"
    >
      {repositories.map((repository, index) => (
        <RepositoryTab
          key={repository.id}
          repository={repository}
          index={index}
          selected={selectedRepositoryID === repository.id}
          count={
            localRepositoryStateLookup.get(repository.id)?.changedFilesCount
          }
          onSelect={onSelect}
          onClose={closeTab}
          onKeyDown={onKeyDown}
          onButtonRef={onButtonRef}
        />
      ))}
    </div>
  )
}

interface IRepositoryTabProps {
  readonly repository: Repository | CloningRepository
  readonly index: number
  readonly selected: boolean
  readonly count: number | undefined
  readonly onSelect: IRepositoryTabsProps['onSelect']
  readonly onClose: (index: number) => void
  readonly onKeyDown: (event: React.KeyboardEvent, index: number) => void
  readonly onButtonRef: (
    repositoryID: number,
    button: HTMLButtonElement | null
  ) => void
}

function RepositoryTab({
  repository,
  index,
  selected,
  count,
  onSelect,
  onClose,
  onKeyDown,
  onButtonRef,
}: IRepositoryTabProps) {
  const name =
    repository instanceof Repository
      ? repository.alias ?? repository.name
      : repository.name
  const status =
    repository instanceof CloningRepository
      ? 'Cloning repository'
      : repository.missing
      ? 'Repository missing'
      : count === undefined
      ? 'Checking for uncommitted changes'
      : `${count} uncommitted ${count === 1 ? 'file' : 'files'}`
  const onClick = React.useCallback(
    () => onSelect(repository),
    [onSelect, repository]
  )
  const onCloseClick = React.useCallback(() => onClose(index), [onClose, index])
  const onTabKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => onKeyDown(event, index),
    [onKeyDown, index]
  )
  const onRef = React.useCallback(
    (button: HTMLButtonElement | null) => onButtonRef(repository.id, button),
    [onButtonRef, repository.id]
  )

  return (
    <TooltippedContent
      tagName="div"
      className={classNames('repository-tab', { selected })}
      tooltip={`${repository.path} — ${status}`}
    >
      <button
        id={`repository-tab-${repository.id}`}
        type="button"
        className="repository-tab-select"
        role="tab"
        aria-selected={selected}
        aria-controls="repository-tab-panel"
        aria-label={`${name}, ${status}`}
        aria-describedby={`repository-tab-path-${repository.id}`}
        tabIndex={selected ? 0 : -1}
        ref={onRef}
        onClick={onClick}
        onKeyDown={onTabKeyDown}
      >
        <Octicon symbol={iconForRepository(repository)} />
        <span className="repository-tab-name">{name}</span>
        <span id={`repository-tab-path-${repository.id}`} className="sr-only">
          {repository.path}
        </span>
        {count !== undefined && count > 0 && (
          <span className="repository-tab-count" aria-hidden={true}>
            {count}
          </span>
        )}
      </button>
      <button
        type="button"
        className="repository-tab-close"
        aria-label={`Close ${name}`}
        tabIndex={selected ? 0 : -1}
        onClick={onCloseClick}
      >
        <Octicon symbol={octicons.x} />
      </button>
    </TooltippedContent>
  )
}
