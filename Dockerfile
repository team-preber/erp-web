# erp-web 배포 이미지
# Jenkins Build 단계에서 만든 dist(정적 파일)를 Nginx로 서빙한다.
# 빌드는 Jenkins가 하므로 이미지 안에서 npm을 실행하지 않는다.
FROM nginx:stable-alpine

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
