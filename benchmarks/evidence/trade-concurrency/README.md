# 협의 동시성 실험 증거

같은 매물의 여러 협의방에서 최종 동의가 경쟁하는 경우, 한 협의방의 양측이 동시에 동의하는 경우, 같은 기업이 중복 동의하는 경우를 검증합니다. JUnit은 회차마다 새 매물과 협의방을 커밋한 뒤 요청을 동시에 실행하고, 정리 전에 DB 상태를 기록합니다.

- Run ID: `20261216-234405-158855_77af9d5`
- Original run: `benchmarks/results/concurrency/20261216-234405-158855_77af9d5`
- Git commit: `77af9d59f286cc0dc7daaf1c202be08c84759aa4`
- Working tree dirty: `False`
- MySQL `8.4.13`, session isolation `REPEATABLE-READ`, 2900 request transactions
