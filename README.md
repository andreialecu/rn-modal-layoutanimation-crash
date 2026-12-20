# iOS Fabric: unmounting a modal in a commit that `LayoutAnimation` animates crashes

When `LayoutAnimation.configureNext` animates the commit that removes a `<Modal>` (or any view with
the `RootNodeKind` trait, such as a react-native-screens modal screen), the app crashes on iOS:

```
RCTComponentViewRegistry: Attempt to query unregistered component.
-[RCTComponentViewRegistry componentViewDescriptorWithTag:]
RCTPerformMountInstructions
-[RCTMountingManager performTransaction:]
std::terminate()
LayoutAnimationDelegateProxy::activityDidChange(...)
```

## Environment

- React Native 0.88.1, New Architecture, Hermes (Expo SDK 58.0.26 as the host app only)
- iOS 27.2 simulator (iPhone 17 Pro), Debug build
- Reproduces with the prebuilt core and with React Native built from source
- `LayoutAnimationKeyFrameManager.cpp` on `main` has the same code

## Steps

```sh
yarn install
yarn expo run:ios
```

Tap **Close**. To run it automatically: `maestro test .maestro/close-modal.yaml`.

[`App.tsx`](App.tsx) (about 25 lines) renders `{open && <Modal visible>…</Modal>}`, and **Close** runs:

```tsx
LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
setOpen(false);
```

**Expected:** the modal closes. **Actual:** the app aborts.

The same crash happens with react-native-screens (4.30.1 and 4.31.0): `configureNext` and then
`navigation.goBack()` from a native-stack screen with `presentation` set to `modal`, `formSheet`,
`fullScreenModal` or `transparentModal` (`RNSModalScreen` also sets `RootNodeKind`). A `card` push
does not crash. To run it, import [`App.screens.tsx`](App.screens.tsx) instead of `App.tsx` in
`index.ts`.

## Cause

`LayoutAnimationKeyFrameManager::pullTransaction` runs every mutation on a node with the
`RootNodeKind` trait immediately:

```cpp
// Immediately execute any mutations on a root node
if (baselineShadowView.traits.check(ShadowNodeTraits::Trait::RootNodeKind)) {
  immediateMutations.push_back(mutation);
  continue;
}
```

So the modal's `Remove` and `Delete` reach the mounting layer at once. The `Remove` and `Delete`
mutations of the modal's descendants are not on root nodes: they become delete animations. When those
animations end, their final mutations remove the descendants from the modal, which the mounting layer
has already deleted, and `componentViewDescriptorWithTag:` throws for the parent tag.

A log of the transactions in the react-native-screens case shows it: transaction 11 has
`Remove 42 (RNSModalScreen) from 44` and `Delete 42`; about 800 animation frames later, the last
transaction has `Remove 40 from 42`, `Remove 38 from 40`, … and their `Delete`s.

## Fix

[`patches/react-native-layout-animation-root-removal.patch`](patches/react-native-layout-animation-root-removal.patch):
when a root node is removed immediately, the `Remove` and `Delete` mutations of its descendants in the
same transaction are also immediate, in their original order.

With the patch (React Native built from source), the crash is gone: `<Modal>` 3 of 3 runs, and the
react-native-screens `modal` and `formSheet` presentations 2 of 2 runs each. Without the patch, all
of them crash on every run.

The upstream fix adds a unit test, `LayoutAnimationTest.removingModalRemovesItsSubtreeWithIt`. Without
the fix it fails with `Update of [3] addresses deleted parent [2]`.

## Controls

| Variant                                                                                    | Crash |
| ------------------------------------------------------------------------------------------ | ----- |
| As in this repo                                                                            | yes   |
| Without `configureNext` (checked with the react-native-screens modal)                      | no    |
| `<Modal visible={open}>` that stays mounted (it unmounts only after its dismiss animation) | no    |
| react-native-screens `card` push instead of a modal                                        | no    |
