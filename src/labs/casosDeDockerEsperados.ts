import type { PassoFeito } from './dockerDeVerdade';

/*
  Gerado: o que o Docker 29.9.3 de verdade deu para cada caso de
  `casosDeDocker.ts`, já normalizado. Para refazer, rode o gerador descrito em
  `dockerSimulado.test.ts` numa máquina com o Docker e as imagens do CI.
*/
export const ESPERADOS_DO_DOCKER: Record<string, PassoFeito[]> = {
  "o hello-world": [
    { saida: "\nHello from Docker!\nThis message shows that your installation appears to be working correctly.\n\nTo generate this message, Docker took the following steps:\n 1. The Docker client contacted the Docker daemon.\n 2. The Docker daemon pulled the \"hello-world\" image from the Docker Hub.\n    (amd64)\n 3. The Docker daemon created a new container from that image which runs the\n    executable that produces the output you are currently reading.\n 4. The Docker daemon streamed that output to the Docker client, which sent it\n    to your terminal.\n\nTo try something more ambitious, you can run an Ubuntu container with:\n $ docker run -it ubuntu bash\n\nShare images, automate workflows, and more with a free Docker ID:\n https://hub.docker.com/\n\nFor more examples and ideas, visit:\n https://docs.docker.com/get-started/\n\n", erro: "", codigo: 0 },
  ],
  "um comando numa Debian": [
    { saida: "oi\n", erro: "", codigo: 0 },
  ],
  "o cat que não acha o arquivo": [
    { saida: "", erro: "cat: /naoexiste: No such file or directory\n", codigo: 1 },
  ],
  "o programa que a imagem não tem": [
    { saida: "", erro: "docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"naoexiste\": executable file not found in $PATH\n\nRun 'docker run --help' for more information\n", codigo: 127 },
    { saida: "semexec Created\n", erro: "", codigo: 0 },
  ],
  "o hello-world não tem ls": [
    { saida: "", erro: "docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"ls\": executable file not found in $PATH\n\nRun 'docker run --help' for more information\n", codigo: 127 },
  ],
  "o Python que cai": [
    { saida: "", erro: "Traceback (most recent call last):\n  File \"<string>\", line 1, in <module>\nZeroDivisionError: division by zero\n", codigo: 1 },
  ],
  "o input sem -i": [
    { saida: "", erro: "Traceback (most recent call last):\n  File \"<string>\", line 1, in <module>\nEOFError: EOF when reading a line\n", codigo: 1 },
  ],
  "o input com -i": [
    { saida: "Nome: Ana\n", erro: "", codigo: 0 },
  ],
  "o arquivo que não está no contêiner": [
    { saida: "", erro: "python: can't open file '//app.py': [Errno 2] No such file or directory\n", codigo: 2 },
  ],
  "o nome repetido": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "", erro: "docker: Error response from daemon: Conflict. The container name \"/um\" is already in use by container \"<ID>\". You have to remove (or rename) that container to be able to reuse that name.\n\nRun 'docker run --help' for more information\n", codigo: 125 },
    { saida: "um\n", erro: "", codigo: 0 },
    { saida: "", erro: "Error response from daemon: No such container: um\n", codigo: 1 },
  ],
  "o nome curto demais": [
    { saida: "", erro: "docker: Error response from daemon: invalid container name (x): name must be at least 2 characters\n\nRun 'docker run --help' for more information\n", codigo: 125 },
  ],
  "a opção que não existe": [
    { saida: "", erro: "unknown flag: --nome\n\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]\n\nRun 'docker run --help' for more information\n", codigo: 125 },
    { saida: "", erro: "unknown shorthand flag: 'z' in -z\n\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]\n\nRun 'docker run --help' for more information\n", codigo: 125 },
    { saida: "", erro: "flag needs an argument: --name\n\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]\n\nRun 'docker run --help' for more information\n", codigo: 125 },
  ],
  "o run sem imagem": [
    { saida: "", erro: "docker: 'docker run' requires at least 1 argument\n\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]\n\nSee 'docker run --help' for more information\n", codigo: 1 },
    { saida: "", erro: "docker: 'docker exec' requires at least 2 arguments\n\nUsage:  docker exec [OPTIONS] CONTAINER COMMAND [ARG...]\n\nSee 'docker exec --help' for more information\n", codigo: 1 },
    { saida: "", erro: "docker: 'docker logs' requires 1 argument\n\nUsage:  docker logs [OPTIONS] CONTAINER\n\nRun 'docker logs --help' for more information\n", codigo: 1 },
    { saida: "", erro: "docker: 'docker stop' requires at least 1 argument\n\nUsage:  docker stop [OPTIONS] CONTAINER [CONTAINER...]\n\nSee 'docker stop --help' for more information\n", codigo: 1 },
  ],
  "o contêiner que não existe": [
    { saida: "", erro: "Error response from daemon: No such container: naoexiste\n", codigo: 1 },
    { saida: "", erro: "Error response from daemon: No such container: naoexiste\n", codigo: 1 },
    { saida: "", erro: "Error response from daemon: No such container: naoexiste\n", codigo: 1 },
    { saida: "", erro: "Error response from daemon: No such container: naoexiste\n", codigo: 1 },
  ],
  "remover o que está rodando": [
    { saida: "<ID>\n", erro: "", codigo: 0 },
    { saida: "", erro: "Error response from daemon: cannot remove container \"dorme\": container is running: stop the container before removing or force remove\n", codigo: 1 },
    { saida: "dorme\n", erro: "", codigo: 0 },
  ],
  "o exec": [
    { saida: "<ID>\n", erro: "", codigo: 0 },
    { saida: "dentro\n", erro: "", codigo: 0 },
    { saida: "", erro: "ls: cannot access '/naoexiste': No such file or directory\n", codigo: 2 },
    { saida: "OCI runtime exec failed: exec failed: unable to start container process: exec: \"naoexiste\": executable file not found in $PATH\r\n", erro: "", codigo: 127 },
    { saida: "pelo exec\n", erro: "", codigo: 0 },
    { saida: "dorme\n", erro: "", codigo: 0 },
  ],
  "o exec num contêiner parado": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "Error response from daemon: container ID is not running\n", erro: "", codigo: 0 },
  ],
  "apagar a imagem que um contêiner usa": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "", erro: "Error response from daemon: conflict: unable to delete python:3.12-slim (must be forced) - container <ID> is using its referenced image <ID>\n", codigo: 1 },
  ],
  "os volumes": [
    { saida: "dados\n", erro: "", codigo: 0 },
    { saida: "dados\n", erro: "", codigo: 0 },
    { saida: "DRIVER  VOLUME NAME\nlocal  dados\n", erro: "", codigo: 0 },
    { saida: "dados\n", erro: "", codigo: 0 },
    { saida: "", erro: "Error response from daemon: get dados: no such volume\n", codigo: 1 },
  ],
  "o volume guarda o que o contêiner apagado escreveu": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "guardado\n", erro: "", codigo: 0 },
    { saida: "", erro: "", codigo: 0 },
    { saida: "", erro: "cat: /x.txt: No such file or directory\n", codigo: 1 },
  ],
  "o volume em uso não sai": [
    { saida: "<ID>\n", erro: "", codigo: 0 },
    { saida: "Error response from daemon: remove v1: volume is in use - [ID]\n", erro: "", codigo: 0 },
    { saida: "usa\n", erro: "", codigo: 0 },
    { saida: "v1\n", erro: "", codigo: 0 },
  ],
  "a pasta do computador dentro do contêiner": [
    { saida: "do computador\n", erro: "", codigo: 0 },
    { saida: "", erro: "", codigo: 0 },
    { saida: "do contêiner\n", erro: "", codigo: 0 },
  ],
  "as variáveis de ambiente": [
    { saida: "Ana\n", erro: "", codigo: 0 },
    { saida: "[]\n", erro: "", codigo: 0 },
    { saida: "[oi]\n", erro: "", codigo: 0 },
    { saida: "1\n", erro: "", codigo: 0 },
  ],
  "o arquivo de variáveis": [
    { saida: "Pioneiros segredo\n", erro: "", codigo: 0 },
  ],
  "o lugar de trabalho e o entrypoint": [
    { saida: "/app\n", erro: "", codigo: 0 },
    { saida: "/\n", erro: "", codigo: 0 },
    { saida: "oi\n", erro: "", codigo: 0 },
  ],
  "o que a imagem do Python tem": [
    { saida: "Python 3.12.16\n", erro: "", codigo: 0 },
    { saida: "pip 25.0.1 from /usr/local/lib/python3.12/site-packages/pip (python 3.12)\n", erro: "", codigo: 0 },
    { saida: "bin\nboot\ndev\netc\nhome\nlib\nlib64\nmedia\nmnt\nopt\nproc\nroot\nrun\nsbin\nsrv\nsys\ntmp\nusr\nvar\n", erro: "", codigo: 0 },
    { saida: "2to3\n2to3-3.12\nidle\nidle3\nidle3.12\npip\npip3\npip3.12\npydoc\npydoc3\npydoc3.12\npython\npython-config\npython3\npython3-config\npython3.12\npython3.12-config\n", erro: "", codigo: 0 },
    { saida: "PRETTY_NAME=\"Debian GNU/Linux 13 (trixie)\"\nNAME=\"Debian GNU/Linux\"\nVERSION_ID=\"13\"\nVERSION=\"13 (trixie)\"\nVERSION_CODENAME=trixie\nDEBIAN_VERSION_FULL=13.8\nID=debian\nHOME_URL=\"https://www.debian.org/\"\nSUPPORT_URL=\"https://www.debian.org/support\"\nBUG_REPORT_URL=\"https://bugs.debian.org/\"\n", erro: "", codigo: 0 },
    { saida: "root\n", erro: "", codigo: 0 },
    { saida: "", erro: "sh: 1: naoexiste: not found\n", codigo: 127 },
    { saida: "", erro: "", codigo: 3 },
    { saida: "GPG_KEY=7169605F62C751356D054A26A821E680E5FA6305\nHOME=/root\nHOSTNAME=<ID>\nLANG=C.UTF-8\nPATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\nPYTHON_SHA256=<ID>\nPYTHON_VERSION=3.12.16\n", erro: "", codigo: 0 },
  ],
  "o -it fora de um terminal": [
    { saida: "", erro: "cannot attach stdin to a TTY-enabled container because stdin is not a terminal\n", codigo: 1 },
  ],
  "o docker sem subcomando conhecido": [
    { saida: "Docker version 29.9.3, build 5457199\n", erro: "", codigo: 0 },
    { saida: "", erro: "docker: unknown command: docker naoexiste\n\nRun 'docker --help' for more information\n", codigo: 1 },
    { saida: "", erro: "Usage:  docker volume COMMAND\n\nManage volumes\n\nCommands:\n  create      Create a volume\n  inspect     Display detailed information on one or more volumes\n  ls          List volumes\n  prune       Remove unused local volumes\n  rm          Remove one or more volumes\n\nRun 'docker volume COMMAND --help' for more information on a command.\n", codigo: 0 },
    { saida: "", erro: "docker: unknown command: docker volume naoexiste\n\nUsage:  docker volume COMMAND\n\nRun 'docker volume --help' for more information\n", codigo: 1 },
  ],
  "a lista de imagens": [
    { saida: "IMAGE  ID  DISK USAGE  CONTENT SIZE  EXTRA\nhello-world:latest  <ID>  25.9kB  9.49kB\nnginx:1.27-alpine  <ID>  74.5MB  21.9MB\npostgres:16  <ID>  668MB  172MB\npython:3.12-slim  <ID>  180MB  45.5MB\n", erro: "", codigo: 0 },
    { saida: "IMAGE  ID  DISK USAGE  CONTENT SIZE  EXTRA\n", erro: "", codigo: 0 },
  ],
  "os contêineres parados e os que rodam": [
    { saida: "fim\n", erro: "", codigo: 0 },
    { saida: "<ID>\n", erro: "", codigo: 0 },
    { saida: "dorme python:3.12-slim \"sleep 300\"\n", erro: "", codigo: 0 },
    { saida: "dorme \"sleep 300\"\nfeito \"echo fim\"\n", erro: "", codigo: 0 },
    { saida: "feito\n", erro: "", codigo: 0 },
    { saida: "2\n", erro: "", codigo: 0 },
    { saida: "dorme\nfeito\n", erro: "", codigo: 0 },
  ],
  "o log de quem escreveu nos dois canais": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "saida\n", erro: "erro\n", codigo: 0 },
    { saida: "canais Exited (3)\n", erro: "", codigo: 0 },
    { saida: "canais\n", erro: "", codigo: 0 },
    { saida: "saida\nsaida\n", erro: "erro\nerro\n", codigo: 0 },
    { saida: "saida\n", erro: "erro\n", codigo: 3 },
  ],
  "o nginx publicado": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "<!DOCTYPE html>\n<html>\n<head>\n<title>Welcome to nginx!</title>\n<style>\nhtml { color-scheme: light dark; }\nbody { width: 35em; margin: 0 auto;\nfont-family: Tahoma, Verdana, Arial, sans-serif; }\n</style>\n</head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and\nworking. Further configuration is required.</p>\n\n<p>For online documentation and support please refer to\n<a href=\"http://nginx.org/\">nginx.org</a>.<br/>\nCommercial support is available at\n<a href=\"http://nginx.com/\">nginx.com</a>.</p>\n\n<p><em>Thank you for using nginx.</em></p>\n</body>\n</html>\n", erro: "", codigo: 0 },
    { saida: "<html>\r\n<head><title>404 Not Found</title></head>\r\n<body>\r\n<center><h1>404 Not Found</h1></center>\r\n<hr><center>nginx/1.27.5</center>\r\n</body>\r\n</html>\r\n", erro: "", codigo: 0 },
    { saida: "HTTP/1.1 200 OK\nServer: nginx/1.27.5\nDate: <DATA>\nContent-Type: text/html\nContent-Length: 615\nLast-Modified: <DATA>\nConnection: keep-alive\nETag: <ETAG>\nAccept-Ranges: bytes\n", erro: "", codigo: 0 },
    { saida: "", erro: "  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n                                 Dload  Upload   Total   Spent    Left  Speed\n\r  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0\r  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0\ncurl: (7) Failed to connect to localhost port 8099 after 0 ms: Couldn't connect to server\n", codigo: 7 },
    { saida: "site 0.0.0.0:8080->80/tcp\n", erro: "", codigo: 0 },
    { saida: "/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration\n/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/\n/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh\n/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh\n/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh\n/docker-entrypoint.sh: Configuration complete; ready for start up\n172.17.0.1 - - [<DATA>] \"GET / HTTP/1.1\" 200 615 \"-\" \"curl/8.5.0\" \"-\"\n172.17.0.1 - - [<DATA>] \"GET /naoexiste HTTP/1.1\" 404 153 \"-\" \"curl/8.5.0\" \"-\"\n172.17.0.1 - - [<DATA>] \"GET / HTTP/1.1\" 200 615 \"-\" \"curl/8.5.0\" \"-\"\n", erro: "", codigo: 0 },
    { saida: "site\n", erro: "", codigo: 0 },
    { saida: "site Exited (0)\n", erro: "", codigo: 0 },
  ],
  "a porta já usada": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "1\n", erro: "docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint dois (<ID>): Bind for 0.0.0.0:8080 failed: port is already allocated\n\nRun 'docker run --help' for more information\n", codigo: 0 },
    { saida: "dois Created\num Up <TEMPO>\n", erro: "", codigo: 0 },
    { saida: "", erro: "docker: invalid hostPort: 99999\n\nRun 'docker run --help' for more information\n", codigo: 125 },
  ],
  "a página do computador no nginx": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "<h1>Clube Pioneiros</h1>\n", erro: "", codigo: 0 },
    { saida: "", erro: "", codigo: 0 },
    { saida: "<h1>Mudou</h1>\n", erro: "", codigo: 0 },
  ],
  "o build de um programa": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 111B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [internal] load build context\n#4 transferring context: <N>B done\n#4 DONE <T>\n\n#5 [1/3] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#5 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#5 DONE <T>\n\n#6 [2/3] WORKDIR /app\n#6 DONE <T>\n\n#7 [3/3] COPY app.py .\n#7 DONE <T>\n\n#8 exporting to image\n#8 exporting layers done\n#8 exporting manifest sha256:<H> done\n#8 exporting config sha256:<H> done\n#8 exporting attestation manifest sha256:<H> done\n#8 exporting manifest list sha256:<H> done\n#8 naming to docker.io/library/ola:latest done\n#8 unpacking to docker.io/library/ola:latest done\n#8 DONE <T>\n", codigo: 0 },
    { saida: "ola\n", erro: "", codigo: 0 },
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 111B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [internal] load build context\n#4 transferring context: <N>B done\n#4 DONE <T>\n\n#5 [1/3] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#5 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#5 DONE <T>\n\n#6 [2/3] WORKDIR /app\n#6 CACHED\n\n#7 [3/3] COPY app.py .\n#7 CACHED\n\n#8 exporting to image\n#8 exporting layers done\n#8 exporting manifest sha256:<H> done\n#8 exporting config sha256:<H> done\n#8 exporting attestation manifest sha256:<H> done\n#8 exporting manifest list sha256:<H> done\n#8 naming to docker.io/library/ola:latest done\n#8 unpacking to docker.io/library/ola:latest done\n#8 DONE <T>\n", codigo: 0 },
    { saida: "", erro: "", codigo: 0 },
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 111B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [internal] load build context\n#4 transferring context: <N>B done\n#4 DONE <T>\n\n#5 [1/3] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#5 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#5 DONE <T>\n\n#6 [2/3] WORKDIR /app\n#6 CACHED\n\n#7 [3/3] COPY app.py .\n#7 DONE <T>\n\n#8 exporting to image\n#8 exporting layers done\n#8 exporting manifest sha256:<H> done\n#8 exporting config sha256:<H> done\n#8 exporting attestation manifest sha256:<H> done\n#8 exporting manifest list sha256:<H> done\n#8 naming to docker.io/library/ola:latest done\n#8 unpacking to docker.io/library/ola:latest done\n#8 DONE <T>\n", codigo: 0 },
    { saida: "ola 2\n", erro: "", codigo: 0 },
  ],
  "o build quieto e o rmi": [
    { saida: "sha256:H\n", erro: "", codigo: 0 },
    { saida: "Untagged: ola:latest\nDeleted: sha256:<H>\n", erro: "", codigo: 0 },
    { saida: "", erro: "Error response from daemon: No such image: ola:latest\n", codigo: 1 },
  ],
  "a instrução escrita errado": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 73B done\n#1 DONE <T>\nDockerfile:2\n--------------------\n   1 |     FROM python:3.12-slim\n   2 | >>> COPI app.py .\n   3 |     \n--------------------\nERROR: failed to build: failed to solve: dockerfile parse error on line 2: unknown instruction: COPI (did you mean COPY?)\n", codigo: 1 },
  ],
  "o WORKDIR sem pasta": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 67B done\n#1 DONE <T>\nDockerfile:2\n--------------------\n   1 |     FROM python:3.12-slim\n   2 | >>> WORKDIR\n   3 |     \n--------------------\nERROR: failed to build: failed to solve: dockerfile parse error on line 2: WORKDIR requires exactly one argument\n", codigo: 1 },
  ],
  "o COPY do que não existe": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 75B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [internal] load build context\n#4 transferring context: <N>B done\n#4 DONE <T>\n\n#5 [2/2] COPY falta.py .\n#5 ERROR: failed to calculate checksum of ref <REF>: \"/falta.py\": not found\n\n#6 [1/2] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#6 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#6 CANCELED\n------\n > [2/2] COPY falta.py .:\n------\nDockerfile:2\n--------------------\n   1 |     FROM python:3.12-slim\n   2 | >>> COPY falta.py .\n   3 |     \n--------------------\nERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref <REF>: \"/falta.py\": not found\n", codigo: 1 },
  ],
  "o RUN que falha": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 102B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [internal] load build context\n#4 transferring context: <N>B done\n#4 DONE <T>\n\n#5 [1/4] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#5 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#5 DONE <T>\n\n#6 [2/4] WORKDIR /app\n#6 DONE <T>\n\n#7 [3/4] RUN echo um && false\n#7 <T> um\n#7 ERROR: process \"/bin/sh -c echo um && false\" did not complete successfully: exit code: 1\n------\n > [3/4] RUN echo um && false:\n<T> um\n------\nDockerfile:3\n--------------------\n   1 |     FROM python:3.12-slim\n   2 |     WORKDIR /app\n   3 | >>> RUN echo um && false\n   4 |     COPY . .\n   5 |     \n--------------------\nERROR: failed to build: failed to solve: process \"/bin/sh -c echo um && false\" did not complete successfully: exit code: 1\n", codigo: 1 },
  ],
  "o RUN que escreve muito": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 131B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [1/2] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#4 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#4 DONE <T>\n\n#5 [2/2] RUN for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo linha $i; done; exit 1\n#5 <T> linha 1\n#5 <T> linha 2\n#5 <T> linha 3\n#5 <T> linha 4\n#5 <T> linha 5\n#5 <T> linha 6\n#5 <T> linha 7\n#5 <T> linha 8\n#5 <T> linha 9\n#5 <T> linha 10\n#5 <T> linha 11\n#5 <T> linha 12\n#5 ERROR: process \"/bin/sh -c for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo linha $i; done; exit 1\" did not complete successfully: exit code: 1\n------\n > [2/2] RUN for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo linha $i; done; exit 1:\n<T> linha 3\n<T> linha 4\n<T> linha 5\n<T> linha 6\n<T> linha 7\n<T> linha 8\n<T> linha 9\n<T> linha 10\n<T> linha 11\n<T> linha 12\n------\nDockerfile:2\n--------------------\n   1 |     FROM python:3.12-slim\n   2 | >>> RUN for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo linha $i; done; exit 1\n   3 |     \n--------------------\nERROR: failed to build: failed to solve: process \"/bin/sh -c for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo linha $i; done; exit 1\" did not complete successfully: exit code: 1\n", codigo: 1 },
  ],
  "o build sem Dockerfile e sem pasta": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 2B done\n#1 DONE <T>\nERROR: failed to build: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory\n", codigo: 1 },
    { saida: "", erro: "ERROR: failed to build: unable to prepare context: path \"semdir\" not found\n", codigo: 1 },
    { saida: "", erro: "ERROR: docker: 'docker buildx build' requires 1 argument\n\nUsage:  docker buildx build [OPTIONS] PATH | URL | -\n\nRun 'docker buildx build --help' for more information\n", codigo: 1 },
  ],
  "o CMD em forma de shell": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 77B done\n#1 WARN: JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 2)\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [1/1] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#4 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#4 DONE <T>\n\n#5 exporting to image\n#5 exporting layers done\n#5 exporting manifest sha256:<H> done\n#5 exporting config sha256:<H> done\n#5 exporting attestation manifest sha256:<H> done\n#5 exporting manifest list sha256:<H> done\n#5 naming to docker.io/library/shell:latest done\n#5 unpacking to docker.io/library/shell:latest done\n#5 DONE <T>\n\n 1 warning found (use docker --debug to expand):\n - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 2)\n", codigo: 0 },
    { saida: "", erro: "python: can't open file '//app.py': [Errno 2] No such file or directory\n", codigo: 2 },
  ],
  "o CMD em JSON quebrado": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "", erro: "/bin/sh: 1: [python,: not found\n", codigo: 127 },
  ],
  "a ordem que aproveita o cache": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 203B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [internal] load build context\n#4 transferring context: <N>B done\n#4 DONE <T>\n\n#5 [1/5] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#5 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#5 DONE <T>\n\n#6 [2/5] WORKDIR /app\n#6 DONE <T>\n\n#7 [3/5] COPY requirements.txt .\n#7 DONE <T>\n\n#8 [4/5] RUN pip install -r requirements.txt\n#8 <T> WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.\n#8 DONE <T>\n\n#9 [5/5] COPY . .\n#9 DONE <T>\n\n#10 exporting to image\n#10 exporting layers done\n#10 exporting manifest sha256:<H> done\n#10 exporting config sha256:<H> done\n#10 exporting attestation manifest sha256:<H> done\n#10 exporting manifest list sha256:<H> done\n#10 naming to docker.io/library/ola:latest done\n#10 unpacking to docker.io/library/ola:latest done\n#10 DONE <T>\n", codigo: 0 },
    { saida: "", erro: "", codigo: 0 },
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 203B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [internal] load build context\n#4 transferring context: <N>B done\n#4 DONE <T>\n\n#5 [1/5] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#5 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#5 DONE <T>\n\n#6 [2/5] WORKDIR /app\n#6 CACHED\n\n#7 [3/5] COPY requirements.txt .\n#7 CACHED\n\n#8 [4/5] RUN pip install -r requirements.txt\n#8 CACHED\n\n#9 [5/5] COPY . .\n#9 DONE <T>\n\n#10 exporting to image\n#10 exporting layers done\n#10 exporting manifest sha256:<H> done\n#10 exporting config sha256:<H> done\n#10 exporting attestation manifest sha256:<H> done\n#10 exporting manifest list sha256:<H> done\n#10 naming to docker.io/library/ola:latest done\n#10 unpacking to docker.io/library/ola:latest done\n#10 DONE <T>\n", codigo: 0 },
    { saida: ".\n..\n.dockerignore\nDockerfile\napp.py\nrequirements.txt\n", erro: "", codigo: 0 },
    { saida: "ola 2\n", erro: "", codigo: 0 },
  ],
  "o -f com outro Dockerfile": [
    { saida: "", erro: "#0 building with \"default\" instance using docker driver\n\n#1 [internal] load build definition from Dockerfile.ruim\n#1 transferring dockerfile: 74B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [1/2] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#4 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#4 DONE <T>\n\n#5 [2/2] RUN false\n#5 ERROR: process \"/bin/sh -c false\" did not complete successfully: exit code: 1\n------\n > [2/2] RUN false:\n------\nDockerfile.ruim:2\n--------------------\n   1 |     FROM python:3.12-slim\n   2 | >>> RUN false\n   3 |     \n--------------------\nERROR: failed to build: failed to solve: process \"/bin/sh -c false\" did not complete successfully: exit code: 1\n", codigo: 1 },
  ],
  "o programa que guarda no volume": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "Material: - Barraca\n", erro: "", codigo: 0 },
    { saida: "Material: - Lanterna\n", erro: "", codigo: 0 },
    { saida: "Material: - Barraca\n", erro: "", codigo: 0 },
    { saida: "Material: - Barraca\n- Lanterna\n", erro: "", codigo: 0 },
    { saida: "Material: ", erro: "Traceback (most recent call last):\n  File \"/app/app.py\", line 5, in <module>\n    nome = input(\"Material: \")\n           ^^^^^^^^^^^^^^^^^^^\nEOFError: EOF when reading a line\n", codigo: 1 },
  ],
  "o Postgres sem senha": [
    { saida: "", erro: "Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the\n       superuser. For example, \"-e POSTGRES_PASSWORD=password\" on \"docker run\".\n\n       You may also use \"POSTGRES_HOST_AUTH_METHOD=trust\" to allow all\n       connections without a password. This is *not* recommended.\n\n       See PostgreSQL documentation about \"trust\":\n       https://www.postgresql.org/docs/current/auth-trust.html\n", codigo: 1 },
  ],
  "o Postgres e o volume dele": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "The files belonging to this database system will be owned by user \"postgres\".\nThis user must also own the server process.\n\nThe database cluster will be initialized with locale \"en_US.utf8\".\nThe default database encoding has accordingly been set to \"UTF8\".\nThe default text search configuration will be set to \"english\".\n\nData page checksums are disabled.\n\nfixing permissions on existing directory /var/lib/postgresql/data ... ok\ncreating subdirectories ... ok\nselecting dynamic shared memory implementation ... posix\nselecting default max_connections ... 100\nselecting default shared_buffers ... 128MB\nselecting default time zone ... Etc/UTC\ncreating configuration files ... ok\nrunning bootstrap script ... ok\nperforming post-bootstrap initialization ... ok\nsyncing data to disk ... ok\n\n\nSuccess. You can now start the database server using:\n\n    pg_ctl -D /var/lib/postgresql/data -l logfile start\n\nwaiting for server to start...<DATA> [<PID>] LOG:  starting PostgreSQL 16.16 (Debian 16.16-1.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit\n<DATA> [<PID>] LOG:  listening on Unix socket \"/var/run/postgresql/.s.PGSQL.5432\"\n<DATA> [<PID>] LOG:  database system was shut down at <DATA>\n<DATA> [<PID>] LOG:  database system is ready to accept connections\n done\nserver started\n\n/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*\n\nwaiting for server to shut down...<DATA> [<PID>] LOG:  received fast shutdown request\n<DATA> [<PID>] LOG:  aborting any active transactions\n<DATA> [<PID>] LOG:  background worker \"logical replication launcher\" (PID <PID>) exited with exit code 1\n<DATA> [<PID>] LOG:  shutting down\n<DATA> [<PID>] LOG:  checkpoint starting: shutdown immediate\n<DATA> [<PID>] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=<T> s, sync=<T> s, total=<T> s; sync files=2, longest=<T> s, average=<T> s; distance=0 kB, estimate=0 kB; lsn=<LSN>\n<DATA> [<PID>] LOG:  database system is shut down\n done\nserver stopped\n\nPostgreSQL init process complete; ready for start up.\n\n", erro: "", codigo: 0 },
    { saida: "1\n", erro: "", codigo: 0 },
    { saida: "banco\n", erro: "", codigo: 0 },
    { saida: "banco\n", erro: "", codigo: 0 },
    { saida: "", erro: "", codigo: 0 },
    { saida: "\nPostgreSQL Database directory appears to contain a database; Skipping initialization\n\n", erro: "", codigo: 0 },
    { saida: "16\n", erro: "", codigo: 0 },
  ],
  "o sleep que ignora o stop": [
    { saida: "", erro: "", codigo: 0 },
    { saida: "dorme\n", erro: "", codigo: 0 },
    { saida: "dorme Exited (137)\n", erro: "", codigo: 0 },
  ],
  "o compose sobe, para e desce": [
    { saida: "", erro: " Network projeto_default Creating \n Network projeto_default Created \n Volume projeto_dados Creating \n Volume projeto_dados Created \n Container projeto-banco-1 Creating \n Container projeto-banco-1 Created \n Container projeto-site-1 Creating \n Container projeto-site-1 Created \n Container projeto-banco-1 Starting \n Container projeto-banco-1 Started \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n Container projeto-banco-1 Waiting \n Container projeto-banco-1 Healthy \n Container projeto-site-1 Waiting \n Container projeto-site-1 Healthy \n", codigo: 0 },
    { saida: "NAME  IMAGE  COMMAND  SERVICE  CREATED  STATUS  PORTS\nprojeto-banco-1  postgres:16  \"docker-entrypoint.s…\"  banco  <TEMPO> ago  Up <TEMPO> (healthy)  5432/tcp\nprojeto-site-1  nginx:1.27-alpine  \"/docker-entrypoint.…\"  site  <TEMPO> ago  Up <TEMPO>  0.0.0.0:8080->80/tcp\n", erro: "", codigo: 0 },
    { saida: "NETWORK ID  NAME  DRIVER  SCOPE\n<ID>  bridge  bridge  local\n<ID>  host  host  local\n<ID>  none  null  local\n<ID>  projeto_default  bridge  local\n", erro: "", codigo: 0 },
    { saida: "DRIVER  VOLUME NAME\nlocal  projeto_dados\n", erro: "", codigo: 0 },
    { saida: "<!DOCTYPE html>\n<html>\n<head>\n<title>Welcome to nginx!</title>\n", erro: "", codigo: 0 },
    { saida: "", erro: " Container projeto-banco-1 Stopping \n Container projeto-banco-1 Stopped \n Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n", codigo: 0 },
    { saida: "", erro: " Container projeto-banco-1 Starting \n Container projeto-banco-1 Started \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n", codigo: 0 },
    { saida: "", erro: " Container projeto-banco-1 Stopping \n Container projeto-banco-1 Stopped \n Container projeto-banco-1 Removing \n Container projeto-banco-1 Removed \n Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n Container projeto-site-1 Removing \n Container projeto-site-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n", codigo: 0 },
    { saida: "DRIVER  VOLUME NAME\nlocal  projeto_dados\n", erro: "", codigo: 0 },
    { saida: "", erro: " Volume projeto_dados Removing \n Volume projeto_dados Removed \n", codigo: 0 },
  ],
  "o volume do compose sobrevive ao down": [
    { saida: "", erro: " Network projeto_default Creating \n Network projeto_default Created \n Volume projeto_dados Creating \n Volume projeto_dados Created \n Container projeto-banco-1 Creating \n Container projeto-banco-1 Created \n Container projeto-site-1 Creating \n Container projeto-site-1 Created \n Container projeto-banco-1 Starting \n Container projeto-banco-1 Started \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n Container projeto-banco-1 Waiting \n Container projeto-banco-1 Healthy \n Container projeto-site-1 Waiting \n Container projeto-site-1 Healthy \n", codigo: 0 },
    { saida: "", erro: " Container projeto-banco-1 Stopping \n Container projeto-banco-1 Stopped \n Container projeto-banco-1 Removing \n Container projeto-banco-1 Removed \n Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n Container projeto-site-1 Removing \n Container projeto-site-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n", codigo: 0 },
    { saida: "", erro: " Network projeto_default Creating \n Network projeto_default Created \n Container projeto-banco-1 Creating \n Container projeto-banco-1 Created \n Container projeto-site-1 Creating \n Container projeto-site-1 Created \n Container projeto-banco-1 Starting \n Container projeto-banco-1 Started \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n Container projeto-banco-1 Waiting \n Container projeto-banco-1 Healthy \n Container projeto-site-1 Waiting \n Container projeto-site-1 Healthy \n", codigo: 0 },
    { saida: "1\n", erro: "", codigo: 0 },
    { saida: "", erro: " Container projeto-banco-1 Stopping \n Container projeto-banco-1 Stopped \n Container projeto-banco-1 Removing \n Container projeto-banco-1 Removed \n Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n Container projeto-site-1 Removing \n Container projeto-site-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n Volume projeto_dados Removing \n Volume projeto_dados Removed \n", codigo: 0 },
    { saida: "DRIVER  VOLUME NAME\n", erro: "", codigo: 0 },
  ],
  "o YAML que o compose recusa": [
    { saida: "", erro: "validating /home/desbravador/projeto/chave.yaml: services.web.imagem false schema\n", codigo: 1 },
    { saida: "", erro: "yaml: line 4: mapping values are not allowed in this context\n", codigo: 1 },
    { saida: "", erro: "yaml: line 3: found character that cannot start any token\n", codigo: 1 },
    { saida: "", erro: "yaml: line 5: did not find expected key\n", codigo: 1 },
    { saida: "", erro: "yaml: line 4: found unexpected end of stream\n", codigo: 1 },
    { saida: "", erro: "failed to parse /home/desbravador/projeto/repetida.yaml: yaml: construct errors: line 1: line 6: mapping key \"environment\" already defined at line 4\n", codigo: 1 },
    { saida: "", erro: "yaml: construct errors: line 4: mapping key \"services\" already defined at line 1\n", codigo: 1 },
    { saida: "", erro: "validating /home/desbravador/projeto/servicos.yaml:  additional properties 'servicos' not allowed\n", codigo: 1 },
    { saida: "", erro: "validating /home/desbravador/projeto/portas.yaml: services.web.ports must be a array\n", codigo: 1 },
    { saida: "", erro: "validating /home/desbravador/projeto/ambiente.yaml: services.web.environment must be a mapping\n", codigo: 1 },
    { saida: "", erro: "empty compose file\n", codigo: 1 },
  ],
  "o projeto que o compose não monta": [
    { saida: "", erro: "service \"web\" has neither an image nor a build context specified: invalid compose project\n", codigo: 1 },
    { saida: "", erro: "service \"web\" depends on undefined service \"banco\": invalid compose project\n", codigo: 1 },
    { saida: "", erro: "service \"web\" refers to undefined volume dados: invalid compose project\n", codigo: 1 },
    { saida: "", erro: "invalid IP address: 8080\n", codigo: 1 },
    { saida: "", erro: "env file /home/desbravador/projeto/falta.env not found: stat /home/desbravador/projeto/falta.env: no such file or directory\n", codigo: 1 },
    { saida: "", erro: "no configuration file provided: not found\n", codigo: 1 },
    { saida: "", erro: "no configuration file provided: not found\n", codigo: 1 },
  ],
  "a variável que falta e a que vem do .env": [
    { saida: "", erro: "time=\"<DATA>\" level=warning msg=\"The \\\"SENHA\\\" variable is not set. Defaulting to a blank string.\"\n Network projeto_default Creating \n Network projeto_default Created \n Container projeto-site-1 Creating \n Container projeto-site-1 Created \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n", codigo: 0 },
    { saida: "-Pioneiros\n", erro: "time=\"<DATA>\" level=warning msg=\"The \\\"SENHA\\\" variable is not set. Defaulting to a blank string.\"\n", codigo: 0 },
    { saida: "", erro: "time=\"<DATA>\" level=warning msg=\"The \\\"SENHA\\\" variable is not set. Defaulting to a blank string.\"\n Container projeto-site-1 Recreate \n Container projeto-site-1 Recreated \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n", codigo: 0 },
    { saida: "NAME  IMAGE  COMMAND  SERVICE  CREATED  STATUS  PORTS\nprojeto-site-1  nginx:1.27-alpine  \"/docker-entrypoint.…\"  site  <TEMPO> ago  Up <TEMPO>  0.0.0.0:9090->80/tcp\n", erro: "time=\"<DATA>\" level=warning msg=\"The \\\"SENHA\\\" variable is not set. Defaulting to a blank string.\"\n", codigo: 0 },
    { saida: "", erro: " Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n Container projeto-site-1 Removing \n Container projeto-site-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n", codigo: 0 },
  ],
  "o atributo version": [
    { saida: "", erro: "time=\"<DATA>\" level=warning msg=\"/home/desbravador/projeto/compose.yaml: the attribute `version` is obsolete, it will be ignored, please remove it to avoid potential confusion\"\n Network projeto_default Creating \n Network projeto_default Created \n Container projeto-site-1 Creating \n Container projeto-site-1 Created \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n", codigo: 0 },
    { saida: "", erro: "time=\"<DATA>\" level=warning msg=\"/home/desbravador/projeto/compose.yaml: the attribute `version` is obsolete, it will be ignored, please remove it to avoid potential confusion\"\n Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n Container projeto-site-1 Removing \n Container projeto-site-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n", codigo: 0 },
  ],
  "o app que acha o banco pelo nome": [
    { saida: "#0 [internal] load local bake definitions\n#0 reading from stdin <N>B done\n#0 DONE <T>\n\n#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 135B done\n#1 DONE <T>\n\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#2 DONE <T>\n\n#3 [internal] load .dockerignore\n#3 transferring context: <N>B done\n#3 DONE <T>\n\n#4 [1/1] FROM docker.io/library/python:3.12-slim@sha256:<H>\n#4 resolve docker.io/library/python:3.12-slim@sha256:<H> done\n#4 DONE <T>\n\n#5 exporting to image\n#5 exporting layers done\n#5 exporting manifest sha256:<H> done\n#5 exporting config sha256:<H> done\n#5 exporting attestation manifest sha256:<H> done\n#5 exporting manifest list sha256:<H> done\n#5 naming to docker.io/library/projeto-app:latest done\n#5 unpacking to docker.io/library/projeto-app:latest done\n#5 DONE <T>\n\n#6 resolving provenance for metadata file\n#6 DONE <T>\n", erro: " Image projeto-app Building \n Image projeto-app Built \n Network projeto_default Creating \n Network projeto_default Created \n Container projeto-app-1 Creating \n Container projeto-app-1 Created \n Container projeto-banco-1 Creating \n Container projeto-banco-1 Created \n Container projeto-banco-1 Starting \n Container projeto-banco-1 Started \n Container projeto-banco-1 Waiting \n Container projeto-banco-1 Healthy \n Container projeto-app-1 Starting \n Container projeto-app-1 Started \n", codigo: 0 },
    { saida: "NAME  IMAGE  COMMAND  SERVICE  CREATED  STATUS  PORTS\nprojeto-app-1  projeto-app  \"python -c 'import s…\"  app  <TEMPO> ago  Exited (0) <TEMPO> ago\nprojeto-banco-1  postgres:16  \"docker-entrypoint.s…\"  banco  <TEMPO> ago  Up <TEMPO> (healthy)  5432/tcp\n", erro: "", codigo: 0 },
    { saida: "app-1  | 172.18.0.2\n", erro: "", codigo: 0 },
    { saida: "/var/run/postgresql:5432 - accepting connections\n", erro: "", codigo: 0 },
    { saida: "", erro: "service \"app\" is not running\n", codigo: 1 },
    { saida: "172.18.0.2\n", erro: " Container projeto-banco-1 Running \n Container projeto-banco-1 Waiting \n Container projeto-banco-1 Healthy \n Container projeto-app-run-<ID> Creating \n Container projeto-app-run-<ID> Created \n", codigo: 0 },
    { saida: "", erro: " Container projeto-banco-1 Running \n Container projeto-banco-1 Waiting \n Container projeto-banco-1 Healthy \n Container projeto-app-run-<ID> Creating \n Container projeto-app-run-<ID> Created \nTraceback (most recent call last):\n  File \"<string>\", line 1, in <module>\nsocket.gaierror: [Errno -2] Name or service not known\n\n", codigo: 1 },
    { saida: "", erro: "Traceback (most recent call last):\n  File \"<string>\", line 1, in <module>\nsocket.gaierror: [Errno -2] Name or service not known\n", codigo: 1 },
    { saida: "", erro: " Container projeto-app-1 Stopping \n Container projeto-app-1 Stopped \n Container projeto-app-1 Removing \n Container projeto-app-1 Removed \n Container projeto-banco-1 Stopping \n Container projeto-banco-1 Stopped \n Container projeto-banco-1 Removing \n Container projeto-banco-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n", codigo: 0 },
  ],
  "a dependência sem healthcheck": [
    { saida: "", erro: " Network projeto_default Creating \n Network projeto_default Created \n Container projeto-banco-1 Creating \n Container projeto-banco-1 Created \n Container projeto-web-1 Creating \n Container projeto-web-1 Created \n Container projeto-banco-1 Starting \n Container projeto-banco-1 Started \n Container projeto-banco-1 Waiting \n Container projeto-banco-1 Error dependency banco failed to start\n Container projeto-web-1 not started: condition \"service_healthy\" of service \"banco\" not met \ndependency failed to start: container projeto-banco-1 has no healthcheck configured\n", codigo: 1 },
    { saida: "", erro: " Container projeto-banco-1 Stopping \n Container projeto-banco-1 Stopped \n Container projeto-banco-1 Removing \n Container projeto-banco-1 Removed \n Container projeto-web-1 Stopping \n Container projeto-web-1 Stopped \n Container projeto-web-1 Removing \n Container projeto-web-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n", codigo: 0 },
  ],
  "os logs e o restart do compose": [
    { saida: "", erro: " Network projeto_default Creating \n Network projeto_default Created \n Container projeto-ola-1 Creating \n Container projeto-ola-1 Created \n Container projeto-site-1 Creating \n Container projeto-site-1 Created \n Container projeto-ola-1 Starting \n Container projeto-ola-1 Started \n Container projeto-site-1 Starting \n Container projeto-site-1 Started \n", codigo: 0 },
    { saida: "ola-1  | oi\n", erro: "", codigo: 0 },
    { saida: "", erro: "no such service: nada\n", codigo: 1 },
    { saida: "", erro: " Container projeto-ola-1 Restarting \n Container projeto-ola-1 Started \n Container projeto-site-1 Restarting \n Container projeto-site-1 Started \n", codigo: 0 },
    { saida: "ola-1  | oi\nola-1  | oi\n", erro: "", codigo: 0 },
    { saida: "", erro: "service \"nada\" is not running\n", codigo: 1 },
    { saida: "1\n", erro: "", codigo: 0 },
    { saida: "", erro: " Container projeto-ola-1 Stopping \n Container projeto-ola-1 Stopped \n Container projeto-ola-1 Removing \n Container projeto-ola-1 Removed \n Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n Container projeto-site-1 Removing \n Container projeto-site-1 Removed \n Network projeto_default Removing \n Network projeto_default Removed \n", codigo: 0 },
  ],
};
