import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as React from 'react'
import { RepositoryTabs } from '../../../src/ui/repository-tabs'
import {
  Repository,
  ILocalRepositoryState,
} from '../../../src/models/repository'
import { CloningRepository } from '../../../src/models/cloning-repository'
import { fireEvent, render, screen } from '../../helpers/ui/render'

const first = new Repository('/repos/first', 1, null, false)
const second = new Repository('/repos/second', 2, null, false, 'My project')

function renderTabs(
  props: Partial<React.ComponentProps<typeof RepositoryTabs>> = {}
) {
  const selected: number[] = []
  const closed: number[] = []
  const defaults = {
    repositories: [first, second],
    selectedRepositoryID: first.id,
    localRepositoryStateLookup: new Map<number, ILocalRepositoryState>([
      [first.id, { changedFilesCount: 2, aheadBehind: null }],
      [second.id, { changedFilesCount: 0, aheadBehind: null }],
    ]),
    appIsFocused: false,
    onSelect: (repository: Repository | CloningRepository) =>
      selected.push(repository.id),
    onClose: (id: number) => closed.push(id),
    onRefresh: async () => {},
    ...props,
  }
  const view = render(<RepositoryTabs {...defaults} />)
  return { selected, closed, view, props: defaults }
}

describe('RepositoryTabs', () => {
  it('shows ordered, named tabs and independent changed-file counts', () => {
    renderTabs()
    const tabs = screen.getAllByRole('tab')
    assert.equal(tabs.length, 2)
    assert.equal(
      tabs[0].getAttribute('aria-label'),
      'first, 2 uncommitted files'
    )
    assert.equal(
      tabs[1].getAttribute('aria-label'),
      'My project, 0 uncommitted files'
    )
    assert.equal(tabs[0].getAttribute('aria-selected'), 'true')
    assert.equal(tabs[1].getAttribute('aria-selected'), 'false')
    assert.equal(tabs[0].tabIndex, 0)
    assert.equal(tabs[1].tabIndex, -1)
    assert.equal(
      tabs[0].querySelector('.repository-tab-count')?.textContent,
      '2'
    )
    assert.equal(tabs[1].querySelector('.repository-tab-count'), null)
    assert.equal(
      document.getElementById(tabs[1].getAttribute('aria-describedby') ?? '')
        ?.textContent,
      second.path
    )
  })

  it('switches repositories without opening another copy of a tab', () => {
    const { selected, closed } = renderTabs()
    fireEvent.click(screen.getAllByRole('tab')[1])
    assert.deepEqual(selected, [second.id])
    assert.deepEqual(closed, [])
  })

  it('reorders tabs across rows and targets the space at the end of a row', () => {
    const moves: number[][] = []
    renderTabs({
      repositories: [
        first,
        second,
        new Repository('/repos/third', 3, null, false),
        new Repository('/repos/fourth', 4, null, false),
        new Repository('/repos/fifth', 5, null, false),
      ],
      onMove: (id, index) => moves.push([id, index]),
    })
    const list = screen.getByRole('tablist')
    const tabs = screen.getAllByRole('tab')
    const wrappers = tabs.map((tab, index) => {
      const wrapper = tab.parentElement
      assert.ok(wrapper)
      wrapper.getBoundingClientRect = () =>
        new window.DOMRect(
          (index % 2) * 100,
          Math.floor(index / 2) * 36,
          100,
          36
        )
      return wrapper
    })

    // jsdom has no DragEvent constructor.
    const dataTransfer = { setData: () => {} }
    const dragOver = (clientX: number, clientY: number) => {
      const event = new window.MouseEvent('dragover', {
        bubbles: true,
        clientX,
        clientY,
      })
      fireEvent(list, Object.assign(event, { dataTransfer }))
    }

    fireEvent.dragStart(tabs[0], { dataTransfer })
    dragOver(10, 80)
    assert.ok(wrappers[4].classList.contains('drop-before'))
    fireEvent.drop(list, { dataTransfer })
    assert.deepEqual(moves, [[1, 3]])

    fireEvent.dragStart(tabs[4], { dataTransfer })
    dragOver(220, 10)
    assert.ok(wrappers[1].classList.contains('drop-after'))
    fireEvent.drop(list, { dataTransfer })
    assert.deepEqual(moves, [
      [1, 3],
      [5, 2],
    ])
  })

  it('closes an inactive tab without selecting it', () => {
    const { selected, closed } = renderTabs()
    fireEvent.click(screen.getByRole('button', { name: 'Close My project' }))
    assert.deepEqual(closed, [second.id])
    assert.deepEqual(selected, [])
    assert.equal(document.activeElement, screen.getAllByRole('tab')[0])
  })

  it('moves focus to a neighboring tab when closing the active tab', () => {
    const { closed } = renderTabs()
    fireEvent.click(screen.getByRole('button', { name: 'Close first' }))
    assert.deepEqual(closed, [first.id])
    assert.equal(document.activeElement, screen.getAllByRole('tab')[1])
  })

  it('supports arrow navigation, Home, End, and Delete', () => {
    const { selected, closed } = renderTabs()
    const tabs = screen.getAllByRole('tab')
    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' })
    assert.equal(document.activeElement, tabs[1])
    fireEvent.keyDown(tabs[1], { key: 'ArrowRight' })
    fireEvent.keyDown(tabs[1], { key: 'Home' })
    fireEvent.keyDown(tabs[0], { key: 'End' })
    assert.deepEqual(selected, [second.id, first.id, first.id, second.id])
    fireEvent.keyDown(tabs[0], { key: 'Delete' })
    assert.deepEqual(closed, [first.id])
  })

  it('updates each tab when its repository status changes', () => {
    const { view, props } = renderTabs()
    view.rerender(
      <RepositoryTabs
        {...props}
        localRepositoryStateLookup={
          new Map([
            [first.id, { changedFilesCount: 0, aheadBehind: null }],
            [second.id, { changedFilesCount: 1, aheadBehind: null }],
          ])
        }
      />
    )
    assert.equal(
      screen.getAllByRole('tab')[0].querySelector('.repository-tab-count'),
      null
    )
    assert.ok(
      screen.getByRole('tab', { name: 'My project, 1 uncommitted file' })
    )
  })

  it('distinguishes unknown status, missing repositories, and clones from clean repos', () => {
    renderTabs({
      repositories: [
        first,
        new Repository('/gone', 3, null, true),
        new CloningRepository('/clone', 'https://github.com/test/clone.git'),
      ],
      localRepositoryStateLookup: new Map(),
    })
    assert.ok(
      screen.getByRole('tab', {
        name: 'first, Checking for uncommitted changes',
      })
    )
    assert.ok(screen.getByRole('tab', { name: 'gone, Repository missing' }))
    assert.ok(screen.getByRole('tab', { name: 'clone, Cloning repository' }))
  })

  it('handles closing the last tab and renders no tablist when none remain', () => {
    const { closed, view, props } = renderTabs({ repositories: [first] })
    fireEvent.click(screen.getByRole('button', { name: 'Close first' }))
    assert.deepEqual(closed, [first.id])
    view.rerender(
      <RepositoryTabs
        {...props}
        repositories={[]}
        selectedRepositoryID={undefined}
      />
    )
    assert.equal(screen.queryByRole('tablist'), null)
  })

  it('polls while focused and stops when the window loses focus or unmounts', async t => {
    let refreshes = 0
    const timeouts: number[] = []
    const cleared: Array<number | undefined> = []
    t.mock.method(
      window,
      'setTimeout',
      (_callback: TimerHandler, delay?: number) => {
        assert.equal(delay, 5000)
        timeouts.push(timeouts.length + 1)
        return timeouts.length
      }
    )
    t.mock.method(window, 'clearTimeout', (id?: number) => cleared.push(id))
    const { view, props } = renderTabs({
      onRefresh: async () => {
        refreshes++
      },
    })
    assert.equal(refreshes, 0)
    view.rerender(<RepositoryTabs {...props} appIsFocused={true} />)
    await Promise.resolve()
    assert.equal(refreshes, 1)
    assert.deepEqual(timeouts, [1])
    view.rerender(<RepositoryTabs {...props} appIsFocused={false} />)
    assert.deepEqual(cleared, [1])
    view.rerender(<RepositoryTabs {...props} appIsFocused={true} />)
    await Promise.resolve()
    assert.equal(refreshes, 2)
    view.unmount()
    assert.deepEqual(cleared, [1, 2])
  })
})
