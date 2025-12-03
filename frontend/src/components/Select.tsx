import React from 'react'

export default function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`px-3 py-2 rounded bg-slate-800 border border-slate-700 ${props.className || ''}`} {...props} />
}

