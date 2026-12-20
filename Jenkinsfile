/*
 * erp-web(프론트엔드) CI 파이프라인
 * - 브랜치(main, dev), PR: 의존성 설치 -> lint -> 타입 체크 + 빌드
 * - dev 브랜치: 정적 파일 이미지 빌드 -> ECR 푸시 -> 배포 EC2에 자동 배포
 * - main 브랜치: 정적 파일 이미지 빌드 -> ECR 푸시 -> EKS(erp-prod)에 helm으로 배포
 * - Node는 Jenkins NodeJS 플러그인에 등록한 node24.24 도구를 사용
 * - ECR_REGISTRY, APP_HOST는 Jenkins 전역 환경 변수, erp-app-ssh는 Jenkins 자격 증명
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
        // ECR 레포 이름이자 배포 스크립트에 넘기는 서비스 이름
        SERVICE_NAME = 'erp-web'
        // erp-infra k8s/values/<이 값>.yaml 로 EKS에 배포
        EKS_SERVICE = 'web'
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

        stage('Docker Build & Push') {
            // dev(개발 서버), main(운영 EKS) 커밋만 이미지로 만듦
            when { anyOf { branch 'dev'; branch 'main' } }
            steps {
                script {
                    // 이미지 태그는 커밋 SHA 앞 12자리
                    String tag = env.GIT_COMMIT.take(12)
                    String image = "${env.ECR_REGISTRY}/${env.SERVICE_NAME}:${tag}"
                    // ECR 태그가 Immutable이라 같은 커밋을 다시 빌드하면 push가 실패하므로 건너뜀
                    int exists = sh(script: "docker manifest inspect ${image} > /dev/null 2>&1", returnStatus: true)
                    if (exists == 0) {
                        echo "${image} 이미 존재하여 건너뜀"
                    } else {
                        sh "docker build -t ${image} ."
                        sh "docker push ${image}"
                    }
                    currentBuild.description = tag
                }
            }
        }

        stage('Deploy') {
            when { branch 'dev' }
            steps {
                // 배포 EC2에서 .env의 WEB_TAG를 바꾸고 erp-web 컨테이너만 교체
                sshagent(credentials: ['erp-app-ssh']) {
                    sh "ssh -o StrictHostKeyChecking=accept-new ubuntu@${env.APP_HOST} '/opt/erp/erp-infra/deploy/deploy.sh ${env.SERVICE_NAME} ${env.GIT_COMMIT.take(12)}'"
                }
            }
        }

        stage('Deploy EKS') {
            // main 브랜치만 운영 EKS(erp-prod)에 반영
            when { branch 'main' }
            environment {
                // 이 빌드 전용 kubeconfig (작업 공간 옆 임시 폴더라 이미지 빌드 컨텍스트에 섞이지 않음)
                KUBECONFIG = "${env.WORKSPACE}@tmp/kube/config"
            }
            steps {
                // 배포 차트와 values는 erp-infra main에 있음
                dir("${env.WORKSPACE}@erp-infra") {
                    git url: 'https://github.com/team-preber/erp-infra.git', branch: 'main'
                }
                // Jenkins 인스턴스 역할(erp-jenkins-role)로 클러스터에 인증, erp 네임스페이스에만 배포 권한
                sh 'aws eks update-kubeconfig --name erp-prod --region ap-northeast-2'
                // helm upgrade --install, 새 파드가 준비되지 않으면 이전 릴리스로 되돌리고 실패
                sh "${env.WORKSPACE}@erp-infra/k8s/scripts/deploy.sh ${env.EKS_SERVICE} ${env.GIT_COMMIT.take(12)}"
            }
        }
    }
}
