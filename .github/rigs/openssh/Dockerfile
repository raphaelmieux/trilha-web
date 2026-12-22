# The OpenSSH that the CC-IE003 simulator is checked against: the client and
# the server of Ubuntu 24.04, in one image that plays either side. The server
# refuses passwords, like a cloud machine created with a key.
FROM mirror.gcr.io/library/ubuntu:24.04
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends openssh-client openssh-server >/dev/null \
 && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /run/sshd \
 && echo 'PasswordAuthentication no' > /etc/ssh/sshd_config.d/50-cloud-init.conf \
 && useradd -m -s /bin/bash deploy && useradd -m -s /bin/bash desbravador
CMD ["/usr/sbin/sshd", "-D", "-e"]
