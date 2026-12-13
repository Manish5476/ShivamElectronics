import {Component, type ReactNode} from 'react';
export default class AppErrorBoundary extends Component<{children:ReactNode},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:Error){console.error('Application render error',error);}
 render(){return this.state.failed?<main className="min-h-dvh grid place-items-center p-6"><section role="alert" className="max-w-md rounded-xl border bg-white text-slate-900 p-6 space-y-3"><h1 className="text-xl font-bold">Something went wrong</h1><p>Reload the page to recover. Your saved data is not affected.</p><button className="erp-primary" onClick={()=>window.location.reload()}>Reload page</button></section></main>:this.props.children;}
}
