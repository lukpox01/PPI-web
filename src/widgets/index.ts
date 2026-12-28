import type { ReactNode } from 'react'
import { basics } from './basics'
import { bool } from './bool'
import { fsm } from './fsm'
import { cpu } from './cpu'
import { micro } from './micro'
import { sys } from './sys'
export const WIDGETS: Record<string, () => ReactNode> = { ...basics, ...bool, ...fsm, ...cpu, ...micro, ...sys }
