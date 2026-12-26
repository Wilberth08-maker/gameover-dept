import { Component, type ReactNode } from 'react'

/** Si la web truena, muestra el mismo respaldo que trae el HTML (scripts/site_head.ts): agendar nunca depende de que todo funcione. */
export class Rescue extends Component<{ html: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    document.documentElement.style.overflow = ''
    document.documentElement.classList.add('rescue-now')
  }

  render() {
    return this.state.failed ? <div dangerouslySetInnerHTML={{ __html: this.props.html }} /> : this.props.children
  }
}
