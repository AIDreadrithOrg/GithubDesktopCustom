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
  readonly onMove?: (repositoryID: number, toIndex: number) => void
  readonly onClose: (repositoryID: number) => void
  readonly onRefresh: () => Promise<void>
}

interface IDropTarget {
  readonly index: number
  readonly after: boolean
}

/** The open repositories, with independent close controls and changed-file counts. */
export function RepositoryTabs({
  repositories,
  selectedRepositoryID,
  localRepositoryStateLookup,
  appIsFocused,
  onSelect,
  onMove,
  onClose,
  onRefresh,
}: IRepositoryTabsProps) {
  const buttons = React.useRef(new Map<number, HTMLButtonElement>())
  const dragging = React.useRef<number>()
  const [dropTarget, setDropTarget] = React.useState<IDropTarget>()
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

  const onDragStart = React.useCallback(
    (id: number, event: React.DragEvent) => {
      dragging.current = id
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('application/x-repository-tab', String(id))
    },
    []
  )

  const endDrag = React.useCallback(() => {
    dragging.current = undefined
    setDropTarget(undefined)
  }, [])

  const onDragLeave = React.useCallback((event: React.DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDropTarget(undefined)
    }
  }, [])

  const onDragOver = React.useCallback(
    (event: React.DragEvent) => {
      if (dragging.current === undefined) {
        return
      }

      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      // Keep the marker on the pointer's row, including the space after its last tab.
      let target: IDropTarget | undefined
      for (let index = 0; index < repositories.length; index++) {
        const tab = buttons.current.get(repositories[index].id)?.parentElement
        if (!tab) {
          continue
        }
        const { top, bottom, left, right } = tab.getBoundingClientRect()
        if (event.clientY < top) {
          break
        }
        if (event.clientY >= bottom) {
          continue
        }
        target = { index, after: event.clientX >= (left + right) / 2 }
        if (event.clientX < right) {
          break
        }
      }
      if (
        target?.index !== dropTarget?.index ||
        target?.after !== dropTarget?.after
      ) {
        setDropTarget(target)
      }
    },
    [repositories, dropTarget]
  )

  const onDrop = React.useCallback(
    (event: React.DragEvent) => {
      const id = dragging.current
      if (id === undefined || dropTarget === undefined) {
        return
      }

      event.preventDefault()
      const from = repositories.findIndex(r => r.id === id)
      const dropIndex = dropTarget.index + (dropTarget.after ? 1 : 0)
      onMove?.(id, from < dropIndex ? dropIndex - 1 : dropIndex)
      endDrag()
    },
    [dropTarget, endDrag, onMove, repositories]
  )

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
      if (event.ctrlKey && event.shiftKey && onMove) {
        onMove(repositories[index].id, nextIndex)
        return
      }
      const repository = repositories[nextIndex]
      buttons.current.get(repository.id)?.focus()
      onSelect(repository)
    },
    [repositories, onSelect, onMove, closeTab]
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
      tabIndex={-1}
      aria-label="Open repositories"
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={endDrag}
      onDragLeave={onDragLeave}
    >
      {repositories.map((repository, index) => (
        <RepositoryTab
          key={repository.id}
          repository={repository}
          index={index}
          selected={selectedRepositoryID === repository.id}
          dropBefore={dropTarget?.index === index && !dropTarget.after}
          dropAfter={dropTarget?.index === index && dropTarget.after}
          onDragStart={
            onMove && repositories.length > 1 ? onDragStart : undefined
          }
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
  readonly dropBefore: boolean
  readonly dropAfter: boolean
  readonly onDragStart?: (id: number, event: React.DragEvent) => void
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
  dropBefore,
  dropAfter,
  onDragStart,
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
  const onTabDragStart = React.useCallback(
    (event: React.DragEvent) => {
      onDragStart?.(repository.id, event)
    },
    [onDragStart, repository.id]
  )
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
      className={classNames('repository-tab', {
        selected,
        'drop-before': dropBefore,
        'drop-after': dropAfter,
      })}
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
        draggable={onDragStart !== undefined}
        onDragStart={onTabDragStart}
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
