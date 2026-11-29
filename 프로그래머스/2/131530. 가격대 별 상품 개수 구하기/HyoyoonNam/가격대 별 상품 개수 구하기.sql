-- 처음에는 재귀 CTE로 푸는 건가.. 싶었음. 그냥 이전 문제가 재귀 CTE였어서 지레짐작.
-- ai한테 "FLOOR로 푸는 게 적합하다"라는 힌트를 받고 풀어냄. 문제가 되게 신박하다.
SELECT      FLOOR(PRICE / 10000) * 10000 as PRICE_GROUP, COUNT(*) as PRODUCTS
FROM        PRODUCT
GROUP BY    FLOOR(PRICE / 10000) * 10000
ORDER BY    PRICE_GROUP ASC;
