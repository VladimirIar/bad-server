import {
    ActionCreatorsMapObject,
    bindActionCreators,
    createAsyncThunk as createThunkHook,
} from '@reduxjs/toolkit'
import { useMemo } from 'react'
import {
    TypedUseSelectorHook,
    useDispatch as dispatchHook,
    useSelector as selectorHook,
} from 'react-redux'

import { WebLarekAPI } from '../utils/weblarek-api'
import { AppDispatch, RootState } from './store'

export const useDispatch = () => dispatchHook<AppDispatch>()

export const useSelector: TypedUseSelectorHook<RootState> = selectorHook

export type AppThunkConfig = {
    extra: WebLarekAPI
    state: RootState
    dispatch: AppDispatch
}

export const createAsyncThunk = createThunkHook.withTypes<AppThunkConfig>()

export const useActionCreators = <Actions extends ActionCreatorsMapObject>(
    actions: Actions
): BoundActions<Actions> => {
    const dispatch = useDispatch()

    return useMemo(
        () =>
            bindActionCreators<Actions, BoundActions<Actions>>(
                actions,
                dispatch
            ),
        [actions, dispatch]
    )
}

export type BoundActions<Actions extends ActionCreatorsMapObject> = {
    [Key in keyof Actions]: BoundAsyncThunk<Actions[Key]>
}

export type BoundAsyncThunk<Thunk> = Thunk extends (
    ...args: infer Args
) => (...args: never[]) => infer Result
    ? (...args: Args) => Result
    : Thunk
