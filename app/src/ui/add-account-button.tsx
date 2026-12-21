import * as React from 'react'
import classNames from 'classnames'
import { showContextualMenu } from '../lib/menu-item'
import { Button } from './lib/button'
import { Octicon, plus, triangleDown } from './octicons'

interface IAddAccountButtonProps {
  readonly className?: string
  readonly onDotComSignIn: () => void
  readonly onEnterpriseSignIn: () => void
}

export class AddAccountButton extends React.PureComponent<IAddAccountButtonProps> {
  private showMenu = () =>
    showContextualMenu([
      { label: 'GitHub.com', action: this.props.onDotComSignIn },
      { label: 'GitHub Enterprise', action: this.props.onEnterpriseSignIn },
    ])

  public render() {
    return (
      <Button
        className={classNames('add-account-button', this.props.className)}
        onClick={this.showMenu}
        ariaHaspopup="menu"
      >
        <Octicon symbol={plus} />
        {__DARWIN__ ? 'Add Account' : 'Add account'}
        <Octicon symbol={triangleDown} />
      </Button>
    )
  }
}
