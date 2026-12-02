git worktree add --detach <temporary checkout> 255cba5; LCX_CORE_SOURCE=<accepted Core> GOWORK=off GOPROXY=off GOSUMDB=off scripts/with-local-core.sh scripts/build-probe-macos.sh; bundle --version
