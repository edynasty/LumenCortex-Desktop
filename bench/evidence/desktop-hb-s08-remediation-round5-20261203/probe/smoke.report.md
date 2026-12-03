# UI probe report: smoke

- result: **pass**
- bundle: `/var/folders/cq/047kqj3x70bg9s6c6vpv4wxh0000gn/T/tmp.yKP7BsRO4i/build/build/bin/LumenCortex Desktop.app`
- bundle version: `{"app":"LumenCortex Desktop","appVersion":"0.1.0","commit":"975a1a511c2420198286374a3168296fa3e19a2b","commitSource":"ldflags","builtAt":"2026-12-03T06:58:19Z","coreModule":"github.com/edynasty/LumenCortex","coreVersion":"(devel)","coreLocal":true,"coreLocalPath":"/Users/tangxingpeng/IdeaProjects/me/LumenCortex/wt/core-hb-s08-consumer-9ccc200","coreRuntimeVersion":"0.1.4-preview","goVersion":"go1.26.5","goos":"darwin","goarch":"arm64","probe":true}`
- macOS: 27.0.1
- rendering gate: ok (visibility visible, raf true)
- document.hasFocus(): false (the app is not the active app; focus-gated rendering may differ)
- run directory: `/var/folders/cq/047kqj3x70bg9s6c6vpv4wxh0000gn/T/tmp.yKP7BsRO4i/probe-smoke`

| step | result | ms | window capture | web snapshot | error |
|---|---|---|---|---|---|
| 01-ready | ok | 101 | - | - |  |
| 02-open-project | ok | 101 | - | - |  |
| 03-project-open | ok | 102 | /var/folders/cq/047kqj3x70bg9s6c6vpv4wxh0000gn/T/tmp.yKP7BsRO4i/probe-smoke/artifacts/03-project-open.png | /var/folders/cq/047kqj3x70bg9s6c6vpv4wxh0000gn/T/tmp.yKP7BsRO4i/probe-smoke/artifacts/03-project-open.web.png |  |
| 04-isolation | ok | 102 | - | - |  |
| 05-main-pane | ok | 202 | /var/folders/cq/047kqj3x70bg9s6c6vpv4wxh0000gn/T/tmp.yKP7BsRO4i/probe-smoke/artifacts/05-new-thread.png | /var/folders/cq/047kqj3x70bg9s6c6vpv4wxh0000gn/T/tmp.yKP7BsRO4i/probe-smoke/artifacts/05-new-thread.web.png |  |
