# 데이터베이스 문서

테이블 설계와 마이그레이션 설명을 이 폴더에 기록합니다. 실제 마이그레이션은 `backend/src/main/resources/db/migration/`에 둡니다.

## 개발용 시드 파일명 변경

개발용 시드를 실행하지 않은 새 DB는 추가 작업이 필요 없습니다. 이전 `V20261030111800__seed_test_accounts.sql`을 이미 적용한 로컬 DB에서 새 12자리 파일명으로 전환할 때만 아래 SQL을 한 번 실행합니다. 시드 데이터는 다시 삽입하지 않고 Flyway 이력 한 행의 버전과 파일명만 바꿉니다.

```sql
UPDATE flyway_schema_history
SET version = '202610301124',
    script = 'V202610301124__seed_test_accounts.sql'
WHERE version = '20261030111800'
  AND script = 'V20261030111800__seed_test_accounts.sql'
  AND success = 1;
```

적용 후 `SELECT ROW_COUNT();`가 `1`인지 확인합니다. 이미 새 버전이 적용된 DB라면 위 조건에 맞는 행이 없어 `0`이 나옵니다. 이 절차는 기존 개발용 DB를 위한 것이며 운영 DB에는 적용하지 않습니다.
