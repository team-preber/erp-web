/*
 * erp-web(프론트엔드) CI 파이프라인
 * - 브랜치(main, develop), PR: 의존성 설치 → lint -> 타입 체크 + 빌드
 * - Node는 Jenkins NodeJS 플러그인에 등록한 node24.24 도구를 사용
 * - 정적 파일 이미지 빌드/ECR 푸시/배포 단계는 ERP-110에서 추가 예정
 * 체크아웃은 Organization Folder가 자동으로 하므로 별도 단계 불필요.
 */
pipeline {
    // 별도 에이전트 없이 Jenkins 서버(Built-In Node)의 실행기에서 빌드
    agent any

    tools {
        nodejs 'node24'
    }

    options {
        // 빌드가 멈춰도 실행기를 무한정 점유하지 않도록 제한
        timeout(time: 20, unit: 'MINUTES')
        // jenkins_home 디스크 보호: 빌드 기록은 최근 20개만 보관
        buildDiscarder(logRotator(numToKeepStr: '20'))
        // 같은 브랜치/PR에 새 커밋이 오면 진행 중인 이전 빌드는 취소
        disableConcurrentBuilds(abortPrevious: true)
        // 콘솔 로그 각 줄에 시간 표시
        timestamps()
    }

    environment {
        // CI 환경임을 도구들에 알림 (대화형 프롬프트,진행률 표시 비활성화)
        CI = 'true'
    }

    stages {
        stage('Install') {
            steps {
                // package-lock.json과 정확히 같은 버전으로 설치
                // lock 파일과 package.json이 맞지 않으면 여기서 실패 하도록
                sh 'npm ci'
            }
        }

        stage('Lint') {
            steps {
                // ESLint 규칙 위반 검사
                sh 'npm run lint'
            }
        }

        stage('Build') {
            steps {
                // build 스크립트 = tsc -b(타입 체크) && vite build(번들링)
                sh 'npm run build'
            }
        }
    }
}
