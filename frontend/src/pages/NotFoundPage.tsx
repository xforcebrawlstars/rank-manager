import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="container page">
      <div className="state-box state-empty">
        <span className="state-icon" aria-hidden="true"><i className="fa-solid fa-compass" /></span>
        <h1>Página não encontrada</h1>
        <p>O endereço informado não existe nesta liga.</p>
        <Link className="btn btn-primary btn-sm" to="/">
          Voltar ao início
        </Link>
      </div>
    </div>
  )
}
