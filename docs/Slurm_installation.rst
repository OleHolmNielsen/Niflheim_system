.. _Slurm_installation:

================================
Slurm installation and upgrading
================================

Click on a heading to expand or collapse it, or use the menu bar on the left.

Jump to our top-level Slurm_ page: :ref:`SLURM`

To get started with Slurm_ see the `Slurm Quick Start`_ Administrator Guide.
See also `CECI Slurm Quick Start Tutorial <https://www.ceci-hpc.be/slurm_tutorial.html>`_.

.. _Slurm Quick Start: https://slurm.schedmd.com/quickstart_admin.html

.. _Slurm: https://www.schedmd.com/
.. _SchedMD: https://www.schedmd.com/
.. _Slurm docs: https://slurm.schedmd.com/
.. _Slurm FAQ: https://slurm.schedmd.com/faq.html
.. _Slurm download: https://slurm.schedmd.com/download.html
.. _Slurm mailing lists: https://lists.schedmd.com/cgi-bin/dada/mail.cgi/list
.. _slurm devel archive: https://groups.google.com/forum/#!forum/slurm-devel
.. _Slurm publications: https://slurm.schedmd.com/publications.html
.. _Slurm tutorials: https://slurm.schedmd.com/tutorials.html
.. _Slurm bugs: https://support.schedmd.com
.. _Slurm man pages: https://slurm.schedmd.com/man_index.html
.. _slurm.conf: https://slurm.schedmd.com/slurm.conf.html
.. _slurmctld: https://slurm.schedmd.com/slurmctld.html
.. _slurmdbd.conf: https://slurm.schedmd.com/slurmdbd.conf.html
.. _slurmdbd: https://slurm.schedmd.com/slurmdbd.html
.. _slurmd: https://slurm.schedmd.com/slurmd.html
.. _sackd: https://slurm.schedmd.com/sackd.html
.. _scontrol: https://slurm.schedmd.com/scontrol.html
.. _configless: https://slurm.schedmd.com/configless_slurm.html
.. _pdsh: https://github.com/grondo/pdsh
.. _ClusterShell: https://clustershell.readthedocs.io/en/latest/intro.html
.. _clush: https://clustershell.readthedocs.io/en/latest/tools/clush.html

Hardware optimization for the slurmctld master server
=====================================================

SchedMD_ recommends that the slurmctld_ server should have only a few, but **very fast CPU cores**, in order to ensure the best responsiveness.

The file system for ``/var/spool/slurmctld/`` should be mounted on the fastest possible disks (SSD or NVMe if possible).

Create global user accounts
===========================

There must be a uniform user and group name space (including UIDs and GIDs) across the cluster,
see the `Slurm Quick Start`_ Administrator Guide.

It is not necessary to permit user logins to the control hosts (*ControlMachine* or *BackupController*),
but the users and groups must be configured on those hosts.
To restrict user login by SSH, use the ``AllowUsers`` parameter in sshd_config_.

Slurm_ and Munge_ require consistent UID and GID across **all servers and nodes in the cluster**,
including the ``slurm`` and ``munge`` users.

**Very important: Avoid UID and GID values below 1000**,
as defined in the standard configuration file ``/etc/login.defs`` by the parameters ``UID_MIN, UID_MAX, GID_MIN, GID_MAX``,
see also the `User identifier`_ page.

Create the users/groups for ``slurm`` and ``munge``, for example:

.. code-block:: bash

  export MUNGEUSER=1005
  groupadd -g $MUNGEUSER munge
  useradd  -m -c "MUNGE Uid 'N' Gid Emporium" -d /var/lib/munge -u $MUNGEUSER -g munge  -s /sbin/nologin munge
  export SlurmUSER=1001
  groupadd -g $SlurmUSER slurm
  useradd  -m -c "Slurm workload manager" -d /var/lib/slurm -u $SlurmUSER -g slurm  -s /bin/bash slurm

.. important::

   Make sure that these same users are **created identically on all nodes**.
   User/group creation must be done **prior to installing RPMs**
   (which would create random UID/GID pairs if these users don't exist).

Please note that UIDs and GIDs up to 1000 are currently reserved for EL Linux system users,
see `this article <https://unix.stackexchange.com/questions/343445/user-id-less-than-1000-on-centos-7>`_
and the file ``/etc/login.defs``.

.. _User identifier: https://en.wikipedia.org/wiki/User_identifier
.. _sshd_config: https://linux.die.net/man/5/sshd_config

Slurm authentication plugins
============================

For an overview of authentication see the `Authentication Plugins`_ page.
The authentication method for communications between Slurm components is defined in slurm.conf_
by the AuthType_ parameter which can take one of these **mutually exclusive values:**

* ``auth/munge`` (Slurm's default plugin)
* ``auth/slurm`` (A new plugin from 23.11)

.. warning::

   * All **Slurm daemons, jobs and commands must be terminated** in the entire cluster prior to changing the value of AuthType_!!
   * Changes to the AuthType_ value will interrupt outstanding job steps and prevent them from completing. 

.. _Authentication Plugins: https://slurm.schedmd.com/authentication.html
.. _AuthType: https://slurm.schedmd.com/slurm.conf.html#OPT_AuthType

Munge authentication service
---------------------------------

Munge_ is the default plugin used since the early days of Slurm_ (2003 and before).
The Munge_ authentication plugin identifies and authenticates the user originating a message within Slurm_.
It is recommended to read the `Munge installation`_ guide and the `Munge wiki`_.

On busy servers such as the slurmctld_ server,
the munged_ daemon could become a bottleneck,
see the presentation *Field Notes 5: From The Frontlines of Slurm Support* in the `Slurm publications`_ page.
It is therefore recommended to increase the number of threads,
see the munged_ manual page, however, this is the default in the latest `Munge release`_.
The issue is discussed in 
`excessive logging of: "Suspended new connections while processing backlog" <https://github.com/dun/munge/issues/94>`_.

.. _Munge: https://github.com/dun/munge
.. _Munge installation: https://github.com/dun/munge/wiki/Installation-Guide
.. _Munge wiki: https://github.com/dun/munge/wiki
.. _munged: https://github.com/dun/munge/wiki/Man-8-munged

.. _install_the_latest_munge_version:

Install the latest Munge version
....................................

It is strongly recommended to install the latest `Munge release`_ RPMs (currently 0.5.18)
due to new features and bug fixes.
In particular, Munge_ 0.5.x prior to 0.5.18 has a security vulnerability 
`Buffer overflow in message unpacking allows key leakage and credential forgery <https://github.com/dun/munge/security/advisories/GHSA-r9cr-jf4v-75gh>`_!

Build Munge_ RPM packages by:

.. code-block:: bash

  dnf install wget bzip2-devel rpm-build gcc 
  wget https://github.com/dun/munge/releases/download/munge-0.5.18/munge-0.5.18.tar.xz
  rpmbuild -ta munge-0.5.18.tar.xz

and install them from the directory ``~/rpmbuild/RPMS/x86_64/``.

Notes on Munge_ configuration:

* You should read the page :ref:`configure_maximum_number_of_open_files`
  where it is **highly recommended** to increase the ``fs.file-max``
  limit in ``/etc/sysctl.conf`` significantly on **all Slurm compute nodes**.

* From Munge_ 0.5.16 a new configuration file ``/etc/sysconfig/munge`` is used by the munged_ service.
  It is a good idea to increase the number of threads from 2 to 10 by::

    OPTIONS="--key-file=/etc/munge/munge.key --num-threads=10"

* Munge_ prior to version 0.5.15 has an `issue 94`_ *excessive logging of: "Suspended new connections while processing backlog"*
  which might cause the `munged.log` file to **fill up the system disk**,
  so upgrading to 0.5.18 or greater is recommended.

.. _Munge release: https://github.com/dun/munge/releases
.. _issue 94: https://github.com/dun/munge/issues/94

Install in-distro version of Munge
....................................

The EL8 and EL9 distributions contain Munge_ RPM packages version 0.5.13,
but it is strongly recommended to install the latest version (0.5.18 or greater) as discussed above.

**Not recommended:**
The older in-distro packages may be installed by::

  dnf install munge munge-libs munge-devel

Only in case you have decided to use the **default** EL8/EL9 Munge_ version 0.5.13,
note that this version does have an options file,
see `Let systemd unit file use /etc/sysconfig/munge for munge options <https://github.com/dun/munge/pull/68>`_.

You may want to increase the number of threads in munged_ as follows.
Copy the Systemd_ unit file::

  cp /usr/lib/systemd/system/munge.service /etc/systemd/system/munge.service

See `Modify systemd unit file without altering upstream unit file <https://serverfault.com/questions/840996/modify-systemd-unit-file-without-altering-upstream-unit-file>`_.
Then edit this line in the copied unit file::

  ExecStart=/usr/sbin/munged --num-threads 10

and restart the `munge` service::

  systemctl daemon-reload 
  systemctl restart munge

.. _Systemd: https://en.wikipedia.org/wiki/Systemd

Munge configuration and testing
....................................

By default Munge_ uses an AES_ AES-128 cipher and SHA-256 HMAC_ (*Hash-based Message Authentication Code*).
Display these encryption options by::

  munge -C
  munge -M

.. _AES: https://en.wikipedia.org/wiki/Advanced_Encryption_Standard
.. _HMAC: https://en.wikipedia.org/wiki/Hash-based_message_authentication_code

Generate the Munge key
......................

On the **Head node (only)** create a **global secret key** file ``/etc/munge/munge.key`` with the mungekey_ command
(see the `Munge installation`_ guide) to be used on **every** node in the cluster::

  mungekey --create --verbose

.. _mungekey: https://github.com/dun/munge/wiki/Man-8-mungekey

Alternatively use this command::

  dd if=/dev/urandom bs=1 count=1024 > /etc/munge/munge.key   
  chown munge: /etc/munge/munge.key
  chmod 400 /etc/munge/munge.key

.. note::

   For a discussion of using ``/dev/random`` in stead of ``/dev/urandom`` (pseudo-random) as recommended in the `Munge installation`_ guide,
   see `Myths about /dev/urandom <https://www.2uo.de/myths-about-urandom/>`_.

Securely propagate ``/etc/munge/munge.key`` (e.g., via SSH) to all other hosts within the same security realm::

  scp -p /etc/munge/munge.key hostXXX:/etc/munge/munge.key

For multiple destination hosts use the clush_ command::

  clush -w <node-list> --copy /etc/munge/munge.key --dest /etc/munge/munge.key

Make sure to set the correct ownership and mode on all nodes:

.. code-block:: bash

  chown -R munge: /etc/munge/ /var/log/munge/
  chmod 0700 /etc/munge/ /var/log/munge/

Test the Munge service
.........................

Enable and start the Munge_ service on all nodes::

  systemctl enable munge
  systemctl start  munge

Run some **tests** as described in the `Munge installation`_ guide::

  munge -n 
  munge -n | unmunge          # Displays information about the Munge key
  munge -n | ssh somehost unmunge 
  remunge 

You may check the Munge_ log file ``/var/log/munge/munged.log`` for any warnings or errors.

The new auth/slurm authentication plugin
--------------------------------------------------

For an overview of authentication see the `Authentication Plugins`_ page.
Beginning with version 23.11, Slurm_ has its own ``auth/slurm`` authentication plugin 
(as an alternative to the Munge_ plugin) that can create and validate credentials.
It validates that the requests come from legitimate UIDs and GIDs on other hosts with matching users and groups.

.. warning::

   All **Slurm daemons, jobs and commands must be terminated**
   in the entire cluster prior to changing the value of AuthType_ in slurm.conf_!!

For the ``auth/slurm`` authentication you must have a shared key file ``/etc/slurm/slurm.key``,
but beginning with version 24.05 you may alternatively create a ``/etc/slurm/slurm.jwks`` file with multiple keys as shown below.

.. important::

   The key file(s) must be distributed securely to all nodes in the cluster (for example using clush_).

The `ticket 21683`_ discusses ``How to get started with auth/slurm?``

.. _ticket 21683: https://support.schedmd.com/show_bug.cgi?id=21683

Single slurm.key setup
.........................

For the authentication to happen correctly you must have a shared key file ``/etc/slurm/slurm.key``
on the servers running slurmctld_, slurmdbd_, as well as slurmd_ on the nodes.

You can create a ``/etc/slurm/slurm.key`` file by entering your own text or by generating random data::

  dd if=/dev/urandom of=/etc/slurm/slurm.key bs=1024 count=1

The key file must be owned by ``SlurmUser`` and must not be readable or writable by other users::

  chown slurm:slurm /etc/slurm/slurm.key
  chmod 600 /etc/slurm/slurm.key

Distribute the ``/etc/slurm/slurm.key`` file to all nodes in the cluster (the clush_ command may be used).
The key file needs to be on the machines running slurmctld_, slurmdbd_, slurmd_ and sackd_.
Define these authentication type parameters in slurm.conf_:

* AuthType = auth/slurm
* CredType = cred/slurm

and in slurmdbd.conf_:

* AuthType = auth/slurm

Multiple key setup
.........................

Beginning with version 24.05, you may alternatively create a ``/etc/slurm/slurm.jwks`` file with multiple keys defined,
see the `Authentication Plugins`_ page.

The ``slurm.jwks`` file aids with key rotation, as the cluster does not need to be restarted at once when a key is rotated.
Instead, an ``scontrol reconfigure`` is sufficient.
There are no slurm.conf_ parameters required to use the slurm.jwks file, instead, the presence of the slurm.jwks file enables this functionality.
If the slurm.jwks is not present or cannot be read, the cluster defaults to the slurm.key file.

The structure of ``/etc/slurm/slurm.jwks`` is documented as::

  {
    "keys": [
      {
        "alg": "HS256",
        "kty": "oct",
        "kid": "key-identifier-2",
        "k": "Substitute me!!",
        "use": "default"
      }
    ]
  }

Protect the file::

  chown slurm:slurm /etc/slurm/slurm.jwks
  chmod 600 /etc/slurm/slurm.jwks

To generate a random secret key "k" string this command may be helpful::

  dd if=/dev/urandom count=1 bs=1024 | base64 -w 0 

Build Slurm RPMs
================

Read the `Slurm Quick Start`_ Administrator Guide, especially the section below this text::

  Optional Slurm plugins will be built automatically when the configure script detects that the required build requirements are present. 
  Build dependencies for various plugins and commands are denoted below: 

You must decide which Slurm_ plugins to activate in the RPM packages which you build, especially items such as:

* cgroup_ Task Affinity
* cgroup_v2_ plugin (requires `dbus-devel` and `libbpf` libraries)
* Munge_ support
* Lua Support
* PAM support
* NUMA Affinity

.. _cgroup: https://slurm.schedmd.com/cgroups.html
.. _cgroup_v2: https://slurm.schedmd.com/cgroup_v2.html

Install prerequisites
---------------------

You will need to enable the repositories ``PowerTools`` (EL8) or ``CRB`` (EL9),
see the discussion of `Rocky Linux Repositories`_, and then enable also the EPEL_ repository::

  dnf config-manager --set-enabled powertools # EL8
  dnf config-manager --set-enabled crb        # EL9
  dnf install epel-release
  dnf clean all

Slurm_ can be built with a number of **optional plugins**, each of which has some prerequisite library.
The `Slurm Quick Start`_ guide lists these in the section `Building and Installing Slurm <https://slurm.schedmd.com/quickstart_admin.html#build_install>`_.

Install required Slurm_ prerequisite packages, as well as several optional packages that enable the desired Slurm_ plugins::

  dnf install mariadb-server mariadb-devel
  dnf install rpm-build gcc python3 openssl openssl-devel pam-devel numactl numactl-devel hwloc hwloc-devel lua lua-devel readline-devel rrdtool-devel ncurses-devel gtk2-devel libibmad libibumad perl-Switch perl-ExtUtils-MakeMaker xorg-x11-xauth dbus-devel libbpf bash-completion lz4

We recommend to `install the latest munge version <install_the_latest_munge_version_>`__ (currently 0.5.18) because of bug fixes improving the EL8/EL9 version::

  dnf install munge munge-libs munge-devel

Install the following packages from EPEL_::

  dnf install libssh2-devel man2html

.. _Rocky Linux Repositories: https://wiki.rockylinux.org/rocky/repo/
.. _EPEL: https://fedoraproject.org/wiki/EPEL

.. rst-class:: collapse-all

.. _Optional_prerequisites:

Optional prerequisites
------------------------

Certain Slurm_ tools and plugins require additional prerequisites **before** building Slurm_ RPM packages as shown in the next sections.

FreeIPMI Library for Power Saving
.................................

If you want to implement power saving and monitoring as described in the `Power Saving Guide`_,
then you must install the FreeIPMI_ development library prerequisite::

  dnf install freeipmi-devel

See the presentation *Saving Power with Slurm by Ole Nielsen* in the `Slurm publications`_ page,
and the section on :ref:`ipmi_power_monitoring`.

To build your own EL8/EL9 RPMs with systemd_ support from the source tar-ball::

  dnf install libgcrypt-devel texinfo
  wget https://ftp.gnu.org/gnu/freeipmi/freeipmi-1.6.20.tar.gz
  rpmbuild -ta --with systemd freeipmi-1.6.20.tar.gz

Install the ``freeipmi*`` packages.
Now :ref:`build-slurm-packages` including FreeIPMI_ support::

  rpmbuild <...> --with freeipmi

.. _IPMI: https://en.wikipedia.org/wiki/Intelligent_Platform_Management_Interface
.. _FreeIPMI: https://www.gnu.org/software/freeipmi/
.. _Power Saving Guide: https://slurm.schedmd.com/power_save.html
.. _systemd: https://en.wikipedia.org/wiki/Systemd

OpenPMIx Library
............................

The acronyms *Process Management Interface (PMI)* and *PMI Exascale (PMIx)* are described in the `PMIx history`_ page.

OpenPMIx_ library usage is documented in the Slurm_ `MPI UsersGuide`_, however, the links provided there are outdated!
You should consult the current `OpenPMIx documentation`_ in stead.
There is an `OpenPMIx GitHub`_ development project.
A `PMIx features`_ page describes the PMIx server and client model.

The Slurm_ `MPI UsersGuide`_ has some important notes:

* NOTE: Since Slurm and PMIx lower than 4.x both provide ``libpmi[2].so`` libraries, we recommend you install both pieces of software in different locations.
  Otherwise, these same libraries might end up being installed under standard locations like ``/usr/lib64`` and the package manager would error out, reporting the conflict.

  Author's suggestion: Do **not** install the ``slurm-libpmi`` package because it provides ``libpmi[2].so`` libraries which are probably not needed.

* NOTE: Any application compiled against PMIx should use the same PMIx or at least a PMIx with the same security domain than the one Slurm_ is using, otherwise there could be authentication issues.
  E.g. one PMIx compiled ``--with-munge`` while another compiled ``--without-munge`` (the default since PMIx 4.2.4).
  A workaround which might work is to specify the desired security method adding ``--mca psec native`` to the cli or exporting ``PMIX_MCA_psec=native`` environment variable.

Install prerequisite packages::

  dnf install libevent-devel python3-devel hwloc-devel

.. warning::

   * If your cluster employs Omni-Path_ fabrics,
     the recommended OpenPMIx_ version is 5.0.7 and **not** the later 5.0.8 or 6.0.y versions!
     The reason is that OpenPMIx_ had `removed OPA support`_ starting with version 5.0.8 due to the issues mentioned in this ticket.

   * When using `OpenMPI v5.0`_ you should be running `Slurm 24.11.1`_ (or later) due to this fix::

       Inject OMPI_MCA_orte_precondition_transports when using PMIx.

Download the OpenPMIx_ tar-ball::

  wget https://github.com/openpmix/openpmix/releases/download/v5.0.7/pmix-5.0.7.tar.bz2

and build RPM packages with these special flags::

  rpmbuild --define 'build_all_in_one_rpm 0' --define 'configure_options --with-munge --disable-per-user-config-files' -tb pmix-5.0.7.tar.bz2

You should install the OpenPMIx_ packages on **all** Slurm_ nodes::

  cd ~/rpmbuild/RPMS/x86_64
  dnf install pmix-5.0.7-1.el*.x86_64.rpm pmix-devel-5.0.7-1.el*.x86_64.rpm

Notes:

* Setting ``build_all_in_one_rpm`` to 0 will build separate RPM packages.

* The ``--with-munge`` enables Munge_ authentification as recommended in the `MPI UsersGuide`_.
  
* The ``per-user-config-files`` is disabled as described in the ``configure`` script::

    Disable per-user configuration files, to save disk accesses during job start-up.
    This is likely desirable for large jobs.
    Note that this can also be achieved by environment variables at run-time.
    (default: enabled)

* A documented OpenPMIx_ ``configure`` option ``--with-slurm`` was actually removed as explained in `issue 3611`_,
  so you should not try to use it.

.. _OpenPMIx: https://pmix.org/
.. _OpenPMIx documentation: https://docs.openpmix.org/en/v5.0.8/
.. _OpenPMIx GitHub: https://github.com/openpmix/openpmix
.. _PMIx features: https://pmix.org/features
.. _PMIx history: https://docs.openpmix.org/en/latest/history.html
.. _issue 3611: https://github.com/openpmix/openpmix/issues/3611
.. _MPI UsersGuide: https://slurm.schedmd.com/mpi_guide.html
.. _Omni-Path: https://www.cornelisnetworks.com/products/omni-path-100
.. _removed OPA support: https://github.com/open-mpi/ompi/issues/13397#issuecomment-3258354734
.. _Slurm 24.11.1: https://github.com/SchedMD/slurm/blob/master/CHANGELOG/slurm-24.11.md#changes-in-slurm-24111
.. _OpenMPI v5.0: https://www.open-mpi.org/software/ompi/v5.0/

Slurm REST API
..........................

If you want to build the **Slurm REST API** daemon named slurmrestd_,
then you must install these prerequisites also::

  dnf install http-parser-devel json-c-devel libjwt-devel 

.. note::

   The minimum version requirements are listed in the rest_quickstart_ guide:

   * HTTP Parser (>= v2.6.0),
   * LibYAML (optional, >= v0.2.5),
   * JSON-C (>= v1.12.0).

See the presentation *Slurm's REST API by Nathan Rini, SchedMD* in the `Slurm publications`_ page.
You may like to install the `jq - Command-line JSON processor <https://jqlang.github.io/jq/>`_ also::
   
  dnf install jq

.. _slurmrestd: https://slurm.schedmd.com/rest.html
.. _rest_quickstart: https://slurm.schedmd.com/rest_quickstart.html#prereq

YAML Output
...................

For **EL9 only**: Enable YAML_ command output (for example, ``sinfo --yaml``) by installing the ``libyaml-devel`` library::

  dnf install libyaml-devel  # EL9 only

* .. important::

     The `libyaml` **must** be version >= 0.2.5, see `ticket 17673`_,
     and EL9 provides this version.
     The `libyaml` provided by EL8 is version 0.1.X and **should not be used**!

.. _YAML: https://en.wikipedia.org/wiki/YAML
.. _ticket 17673: https://support.schedmd.com/show_bug.cgi?id=17673

.. _nvidia-nvml-LIBRARY-AND-gpu-gres:

NVIDIA NVML Library and GPU GRES
.....................................

Slurm_ supports the ability to define and schedule arbitrary Generic RESources (GRES_).
Additional built-in features are enabled for specific GRES_ types, including Graphics Processing Units (GPUs),
CUDA Multi-Process Service (MPS) devices, and Sharding through an extensible plugin mechanism.

If the GRES_ information in the slurm.conf_ file does not fully describe those resources,
then a gres.conf_ file should be included.
See also :ref:`generic-resources-(gres)-and-gpus`.

Both ``AutoDetect=nvml`` and ``AutoDetect=nvidia`` detect NVIDIA GPUs when configured in gres.conf_.
Here ``AutoDetect=nvidia`` (added in Slurm_ 24.11) doesn't require the *NVIDIA Management Library* (NVML_) library to be installed,
but doesn't detect MIG_ or NVLink_.
The most complete hardware detection mechanisms are configured with the AutoDetect_ option,
for example, ``AutoDetect=nvml``.

Configuring Slurm with NVML
................................

To enable NVML_ support the required development libraries and headers must be installed **before** building the Slurm_ packages.
All NVIDIA GPU nodes should have the full set of NVIDIA drivers installed which include the NVML_ libraries.
However, the NVML_ libraries do not need to be installed on nodes that do not have GPUs,
including for example the slurmctld_ server.

For **build hosts** an alternative method for providing NVML_ libraries can be used:

* Download a small (~200 kB) package from
  the `NVIDIA developer repository <https://developer.download.nvidia.com/compute/cuda/repos/rhel9/x86_64/>`_
  (this link points to the *rhel9* repo, change as needed).
  For example, download and install the `CUDA-NVML` version 13.2 library to `/usr/local` by::

    wget https://developer.download.nvidia.com/compute/cuda/repos/rhel9/x86_64/cuda-nvml-devel-13-2-13.2.86-1.x86_64.rpm
    dnf install cuda-nvml-devel-13-2-13.2.86-1.x86_64.rpm
    ln -s /usr/local/cuda-13.2 /usr/local/cuda

Now :ref:`build-slurm-packages` including NVML_ support::

  rpmbuild <...> --with nvml

The Slurm_ RPM building is going to look for and find the NVML_ files ``libnvidia-ml.so`` and ``nvml.h`` in ``/usr/local/cuda``.

.. important::

   A `CUDA NVML` library must be installed on all **build hosts** 
   as well as on all **NVIDIA GPU nodes** which are defined in gres.conf_ file with the ``AutoDetect=nvml`` option.
   Please note that this library is **not required** on CPU-only nodes which are not listed in the gres.conf_ file.

.. _GRES: https://slurm.schedmd.com/gres.html
.. _AutoDetect: https://slurm.schedmd.com/gres.html#AutoDetect
.. _NVML: https://developer.nvidia.com/management-library-nvml
.. _NVLink: https://en.wikipedia.org/wiki/NVLink
.. _MIG: https://www.nvidia.com/en-us/technologies/multi-instance-gpu/
.. _gres.conf: https://slurm.schedmd.com/gres.conf.html

Install MariaDB database
------------------------

First install the MariaDB_ database version 10.3::

  dnf install mariadb-server mariadb-devel

.. important::

   Do not forget to configure the database as described in the :ref:`Slurm_database` page!

If you plan to use Ansible_ to manage the database, it will require this Python package::

  dnf install python3-mysql (EL8)
  dnf install python3-PyMySQL (EL9)

.. _Ansible: https://www.ansible.com/

.. _build-slurm-packages:

Build Slurm packages
--------------------

Get the Slurm_ source code from the `Slurm download`_ page.

Set the version (for example, 26.05.6 and build Slurm_ RPM packages by::

  export VER=26.05.6
  rpmbuild -ta slurm-$VER.tar.bz2 --with mysql

Notes about the ``--with mysql`` option:

* The ``--with mysql`` option is not strictly necessary because the ``slurm-slurmdbd`` package will be built by default, 
  but using this option will catch the scenario where your forgot to install the ``mariadb-devel`` packages as described above, see also `ticket 8882`_
  and this `mailing list posting <https://lists.schedmd.com/pipermail/slurm-users/2020-April/005245.html>`_.
* From Slurm_ 23.11 the ``--with mysql`` option has been removed, see the NEWS_ file.
  The default behavior now is to always require one of the sql development libraries.

**Recommendation:**
In our setup we build packages with these options::

  rpmbuild -ta slurm-26.05.6.tar.bz2 --with slurmrestd --with freeipmi --with pmix --with nvml      # EL8
  rpmbuild -ta slurm-26.05.6.tar.bz2 --with slurmrestd --with freeipmi --with pmix --with nvml --with yaml  # EL9

The RPM packages will typically be found in ``$HOME/rpmbuild/RPMS/x86_64/`` and should be installed on all relevant nodes.

.. _LTO: https://johanengelen.github.io/ldc/2016/11/10/Link-Time-Optimization-LDC.html
.. _ticket 14565: https://support.schedmd.com/show_bug.cgi?id=14565
.. _MariaDB: https://mariadb.org/
.. _MySQL: https://www.mysql.com/
.. _ticket 8882: https://support.schedmd.com/show_bug.cgi?id=8882

Build Slurm with optional features
.......................................

You may build Slurm_ packages including optional features as documented above in `Optional prerequisites <Optional_prerequisites_>`__:

* If you want to implement power saving as described in the `Power Saving Guide`_ then you can ensure that FreeIPMI_ gets built in by adding::

    rpmbuild <...> --with freeipmi

  This will be available from Slurm_ 23.11 where the presense of the ``freeipmi-devel`` package gets verified, see `ticket 17900`_.

* Build with PMIx (OpenPMIx_) support::

    rpmbuild <...> --with pmix

  The ``slurm-slurmd`` package will now have ``pmix`` as a prerequisite.

* If you want to build the **Slurm REST API** daemon named slurmrestd_ you must add::

    rpmbuild <...> --with slurmrestd

* Build with NVML_ support (see :ref:`nvidia-nvml-LIBRARY-AND-gpu-gres`)::

    rpmbuild <...> --with nvml

* For EL9 only: Enable YAML_ command output (for example, ``sinfo --yaml``)::

    rpmbuild <...> --with yaml

  .. note::

     Notice that `libyaml` version 0.2.5 or later is required (see above), and this is only available starting with EL9,
     so the ``--with yaml`` option should **not** be used on EL8 and older releases!

.. _ticket 17900: https://support.schedmd.com/show_bug.cgi?id=17900

.. _Installing_RPMs:

Installing RPMs
===============

Study the configuration information in the Quick Start `Administrator Guide`_.
The RPMs to be installed on the head node, compute nodes, and slurmdbd_ node can vary by configuration, but here is a suggested starting point:

Head node
---------

**Head** node where the slurmctld_ daemon runs::

  export VER=26.05.6
  dnf install slurm-$VER*rpm slurm-devel-$VER*rpm slurm-perlapi-$VER*rpm slurm-torque-$VER*rpm slurm-example-configs-$VER*rpm
  systemctl enable slurmctld

The following must be done on the Head node because the RPM installation does not include this.
Create the spool and log directories and make them owned by the slurm user::

  mkdir /var/spool/slurmctld /var/log/slurm
  chown slurm: /var/spool/slurmctld /var/log/slurm
  chmod 755 /var/spool/slurmctld /var/log/slurm

Create log files::

  touch /var/log/slurm/slurmctld.log 
  chown slurm: /var/log/slurm/slurmctld.log 

Servers which should offer slurmrestd_ should install also this package::

  dnf install slurm-slurmrestd-$VER*rpm

The *slurm-torque* package could perhaps be omitted, but it does contain a useful ``/usr/bin/mpiexec`` wrapper script.

Compute nodes
-------------

On **Compute nodes** install slurmd_ and possibly also the *slurm-pam_slurm* RPM package to prevent rogue users from logging in::

  export VER=26.05.6
  dnf install slurm-slurmd-$VER*rpm slurm-pam_slurm-$VER*rpm
  systemctl enable slurmd

The following must be done on each compute node because the RPM installation does not include this.
Create the slurmd_ spool and log directories and make the correct ownership::

  mkdir /var/spool/slurmd /var/log/slurm
  chown slurm: /var/spool/slurmd  /var/log/slurm
  chmod 755 /var/spool/slurmd  /var/log/slurm

Create log files::

  touch /var/log/slurm/slurmd.log 
  chown slurm: /var/log/slurm/slurmd.log 

Database node
-------------

**Database** (slurmdbd_ service) node::

  export VER=26.05.6
  dnf install slurm-$VER*rpm slurm-devel-$VER*rpm slurm-slurmdbd-$VER*rpm 

Create the slurmdbd_ log directory and log file, and make the correct ownership and permissions::

  mkdir /var/log/slurm
  touch /var/log/slurm/slurmdbd.log 
  chown slurm: /var/log/slurm /var/log/slurm/slurmdbd.log
  chmod 750 /var/log/slurm
  chmod 640 /var/log/slurm/slurmdbd.log 

Explicitly enable the slurmdbd_ service::

  systemctl enable slurmdbd

Login nodes
-----------

On **Login nodes** install these packages::

  export VER=26.05.6
  dnf install slurm-$VER*rpm slurm-devel-$VER*rpm slurm-contribs-$VER*rpm slurm-perlapi-$VER*rpm 

.. _configure-slurm-logging:

Configure Slurm logging
-----------------------

  The Slurm_ logfile directory is undefined in the RPMs since you have to define it in slurm.conf_.
  See *SlurmdLogFile* and *SlurmctldLogFile* in the slurm.conf_ page, and *LogFile* in the slurmdbd.conf_ page.

  Check your logging configuration with::

    # grep -i logfile /etc/slurm/slurm.conf
    SlurmctldLogFile=/var/log/slurm/slurmctld.log
    SlurmdLogFile=/var/log/slurm/slurmd.log
    # scontrol show config | grep -i logfile
    SlurmctldLogFile        = /var/log/slurm/slurmctld.log
    SlurmdLogFile           = /var/log/slurm/slurmd.log
    SlurmSchedLogFile       = /var/log/slurm/slurmsched.log

  If log files are configured, you have to create the log file directory manually::

    mkdir /var/log/slurm
    chown slurm.slurm /var/log/slurm

  See the more general description in `ticket 8272`_.

.. _Administrator Guide: https://slurm.schedmd.com/quickstart_admin.html
.. _ticket 8272: https://support.schedmd.com/show_bug.cgi?id=8272

.. _upgrading-slurm:

Upgrading Slurm
===============

Preparing for an upgrade of Slurm
---------------------------------

New Slurm_ updates are released about every 6 months (the interval was 9 months prior to Slurm_ 24.05).
Follow the `Upgrade Guide`_ instructions in the `Slurm Quick Start`_ page,
see also presentations by Tim Wickberg in the `Slurm publications`_ page.
Pay attention to these statements: 

* You may upgrade **at most by 2 major versions** (and 3 versions starting from 24.11), see the `Upgrade Guide`_ page.
* When upgrading the version to a higher release number (e.g from 22.05.x to 23.02.x) **always** upgrade the slurmdbd_ daemon first.
* Be mindful of your configured ``SlurmdTimeout`` and ``SlurmctldTimeout`` values:
  Increase/decrease them as needed.
* The recommended upgrade order is that versions may be mixed as follows::

    slurmdbd >= slurmctld >= slurmd >= commands

  Actually, the term "commands" here primarily refers to the **login nodes**,
  because all Slurm_ commands (sinfo_ , squeue_ etc.) are **not interoperable** with an older slurmctld_ version,
  as explained in `ticket 17418`_, due to RPC_ changes!
  It is OK to upgrade Slurm_ on login nodes **after** slurmctld_ has been upgraded.
  The slurmd_ on compute nodes can be upgraded over a period of time,
  and older slurmd_ versions will continue to work with an upgraded slurmctld_,
  although it is recommended to upgrade as soon as possible.
* The following command can report current jobs that have been orphaned on the local cluster,
  and for correct accounting it is important to clean up such jobs.
  Display and fix any `Runaway jobs`_::

    sacctmgr show RunawayJobs

  Note: The user **must** respond ``y`` or ``n`` for every job reported, and non-terminal input may cause an infinite loop! 
  Therefore sacctmgr_ should not be run in a cron_ job or similar.

Regarding the Slurm_ database, also make sure to:

* Make a database dump (see :ref:`backup-and-restore-of-database`) prior to the slurmdbd_ upgrade.
* Start the slurmdbd_ service manually after the upgrade in order to avoid timeouts (see `ticket 4450`_).
  In stead of starting the slurmdbd_ Systemd_ service, it **strongly recommended to start the slurmdbd daemon manually**.
  If you use the ``systemctl`` command, it is very likely to **exceed a Systemd_ time limit** and kill slurmdbd_ before the database conversion has been completed!
  
  The recommended way to perform the slurmdbd_ database upgrade is therefore::

    time slurmdbd -D -vvv

  See further info below.

.. _Upgrade Guide: https://slurm.schedmd.com/upgrades.html
.. _ticket 4450: https://support.schedmd.com/show_bug.cgi?id=4450
.. _sinfo: https://slurm.schedmd.com/sinfo.html
.. _squeue: https://slurm.schedmd.com/squeue.html
.. _sacctmgr: https://slurm.schedmd.com/sacctmgr.html
.. _RPC: https://en.wikipedia.org/wiki/Remote_procedure_call
.. _Runaway jobs: https://slurm.schedmd.com/sacctmgr.html#OPT_RunawayJobs
.. _cron: https://en.wikipedia.org/wiki/Cron

Upgrade of MySQL/MariaDB
------------------------

If you restore a database dump (see :ref:`backup-and-restore-of-database`)
onto a different server running a **newer MySQL/MariaDB version**, 
there are some extra steps.

See `Upgrading from MySQL to MariaDB <https://mariadb.com/kb/en/library/upgrading-from-mysql-to-mariadb/>`_ 
about running the mysql_upgrade_ command::

  mysql_upgrade

whenever major (or even minor) version upgrades are made, or when migrating from MySQL_ to MariaDB_.

It may be necessary to restart the ``mysqld`` service or reboot the server after this upgrade (??).

.. _mysql_upgrade: https://mariadb.com/kb/en/library/mysql_upgrade/

Make a dry run database upgrade
-------------------------------

**Optional but strongly recommended**: You can test the database upgrade procedure before doing the real upgrade.

In order to verify and time the slurmdbd_ database upgrade you may make a `dry run`_ upgrade for testing before actual deployment.

.. _dry run: https://en.wikipedia.org/wiki/Dry_run_(testing)

Here is a suggested procedure:

1. Drain a compute node running the **current** Slurm_ version and use it for testing the database.

2. Install the database RPM packages and configure the database **EXACTLY** as described in the :ref:`Slurm_database` page::

     dnf install mariadb-server mariadb-devel

3. Configure the MySQL_/MariaDB_ database as described in the :ref:`Slurm_database` page:

   * :ref:`Setup_mariadb`
   * :ref:`InnoDB_configuration`

4. Copy the latest database dump file (``/root/mysql_dump``, see :ref:`Slurm_database`) from the main server to the compute node.
   Load the dump file into the testing database::

     time mysql -u root -p < /root/mysql_dump

   The MariaDB_/MySQL_ *password* will be asked for.

   .. important::

      Make sure the MariaDB_/MySQL_ database disk space (typically ``/var/lib/mysql``)
      is **at least twice** as big as the normal usage in this folder, see :ref:`database_disk_space`.
      If this is not the case, you must expand the filesystem's disk space sufficiently
      before beginning the upgrade!
      Verify that the disk space usage is well below 50%::

        df -Ph /var/lib/mysql/

   .. important::

      Reading in the database dump may take **many minutes** or even **several hours**
      depending on the size of the dump file, the storage system speed, and the CPU performance.
      The ``time`` command will report the actual time usage.

   If the dump file is in some compressed format use these commands in stead::

     time zcat mysql_dump.gz | mysql -u root -p
     time bzcat mysql_dump.bz2 | mysql -u root -p

   Verify the database contents on the compute node by making a new database dump and compare it to the original dump.

5. Select a suitable *slurm* user's **database password**, say ``XXXXXXXX``.
   Then follow the :ref:`Slurm_database` page instructions (using -p to enter the database password)::

     # mysql -p
     grant all on slurm_acct_db.* TO 'slurm'@'localhost' identified by 'XXXXXXXX' with grant option;
     SHOW GRANTS;
     SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
     SHOW VARIABLES LIKE 'innodb_log_file_size';
     SHOW VARIABLES LIKE 'innodb_lock_wait_timeout';
     quit;

   .. warning::

      Use the *slurm* database user's password **in stead of** ``XXXXXXXX``.

6. The following actions must be performed on the drained compute node.

   First stop the regular slurmd_ daemons on the compute node::

     systemctl stop slurmd

   You may even decide to uninstall the slurmd_ package::

     dnf remove slurm-slurmd

   Install the **OLD** (the cluster's current version, say, NN.NN) additional slurmdbd_ database RPMs as described above::

     VER=NN.NN
     dnf install slurm-slurmdbd-$VER*rpm 

   Information about building RPMs is in the :ref:`Slurm_installation` page.

7. Make sure that the ``/etc/slurm`` directory exists (it is not needed in configless_ Slurm_ clusters)::

     $ ls -lad /etc/slurm
     drwxr-xr-x. 5 root root 4096 Feb 22 10:12 /etc/slurm

   Copy the configuration files from the main server to the compute node::

     /etc/slurm/slurmdbd.conf
     /etc/slurm/slurm.conf

   .. important::

      Edit these files to replace the database server name by ``localhost`` so that all further actions take place on the compute node, **not** the *real* database server.

   Configure this in ``slurmdbd.conf``::

     DbdHost=localhost
     StorageHost=localhost
     StoragePass=<slurm database user password>  # See above

   and configure this in ``slurm.conf``::

     SlurmctldHost=localhost
     AccountingStorageHost=localhost

   Verify that you made the changes correctly::

     $ grep Host= /etc/slurm/slurm*conf
     /etc/slurm/slurm.conf:SlurmctldHost=localhost
     /etc/slurm/slurm.conf:AccountingStorageHost=localhost
     /etc/slurm/slurmdbd.conf:DbdHost=localhost
     /etc/slurm/slurmdbd.conf:StorageHost=localhost

   Set up files and permissions::

     chown slurm: /etc/slurm/slurmdbd.conf
     chmod 600 /etc/slurm/slurmdbd.conf
     touch /var/log/slurm/slurmdbd.log
     chown slurm: /var/log/slurm/slurmdbd.log

8. Make sure that slurmdbd_ is running, and start it if necessary::

     systemctl status slurmdbd
     systemctl start slurmdbd

   Make some query to test slurmdbd_::

     sacctmgr show user -s

   If all is well, stop the slurmdbd_ before the upgrade below::

     systemctl stop slurmdbd

9. At this point you have a Slurm_ database server running an exact copy of your main Slurm_ database!

   Now it is time to do some testing.
   Update all Slurm_ RPMs to the new version (say, 26.05.6 built as shown above)::

     export VER=26.05.6
     dnf update slurm*$VER*.rpm

   Optional:
   In case you use the auto_tmpdir_ RPM package, you have to remove it first because it will block the Slurm_ upgrade,
   see also `Temporary job directories <https://wiki.fysik.dtu.dk/niflheim/Slurm_configuration#temporary-job-directories>`_.

.. _auto_tmpdir: https://github.com/University-of-Delaware-IT-RCI/auto_tmpdir

10. Perform and time the actual database upgrade::

     time slurmdbd -D -vvv

   and wait for the output::

     slurmdbd: debug2: accounting_storage/as_mysql: as_mysql_roll_usage: Everything rolled up

   and do a Control-C_.
   Please note that the database table conversions may take **several minutes** or longer, depending on the size of the tables.

   Write down the timing information from the ``time`` command, since this will be the expected approximate time when you later perform the *real* upgrade.
   However, the storage system performance is important for all database operations, so timings may vary substantially between servers.

   Now start the service as usual::

     systemctl start slurmdbd

11. Make some query to test slurmdbd_::

     sacctmgr show user -s

   and make some other tests to verify that slurmdbd_ is responding correctly.

12. When all tests have been completed successfully, reinstall the compute node to its default installation.

Upgrading on EL8 and EL9
-------------------------

Let's assume that you have built the updated RPM packages for EL8 or EL9
and copied them to the current directory so you can use ``dnf`` commands on the files directly.

Upgrade slurmdbd
................

The upgrading steps for the slurmdbd_ host are:

1. .. important::

      Make sure the MariaDB_/MySQL_ database disk space (typically ``/var/lib/mysql``)
      is **at least twice as big** as the normal usage in this folder, see :ref:`database_disk_space`.
      If this is not the case, you must expand the filesystem's disk space sufficiently
      before beginning the upgrade!
      Verify that the disk space usage is well below 50%::

        df -Ph /var/lib/mysql/

2. First stop the slurmdbd_ service::

     systemctl stop slurmdbd

3. Make a dump of the MySQL_/Mariadb_ database (see :ref:`backup-and-restore-of-database`).

4. Update all RPMs::

     export VER=26.05.6
     dnf update slurm*$VER*.rpm

5. Start the slurmdbd_ service **manually** after the upgrade in order to avoid Systemd_ timeouts (see `ticket 4450`_).
   In stead of starting the slurmdbd_ service with ``systemctl``, it is necessary to **start the daemon manually**.
   If you were to use the ``systemctl`` command, it is very likely to 
   **exceed a system time limit** and kill slurmdbd_ before the database conversion has been completed,
   leading to a corrupted database.

   Perform and time the actual database upgrade::

     time slurmdbd -D -vvv

   The completion of the database conversion may be printed with text like::

     slurmdbd: debug2: accounting_storage/as_mysql: as_mysql_roll_usage: Everything rolled up

   Then stop slurmdbd_ with a Control-C_.

   .. important::

      Reading in the database dump may take **many minutes** or even **several hours**
      depending on the size of the dump file, the storage system speed, and the CPU performance.
      The ``time`` command will report the actual time usage.

6. Now start the slurmdbd_ service normally::

     systemctl start slurmdbd

7. Make some database query to test slurmdbd_::

     sacctmgr show user -s

.. warning::

   Newer versions of user commands like ``sinfo``, ``squeue`` etc. are **not interoperable** with an older
   slurmctld_ version, as explained in `ticket 17418`_, due to RPC_ changes!

.. _ticket 17418: https://support.schedmd.com/show_bug.cgi?id=17418
.. _Control-C: https://en.wikipedia.org/wiki/Control-C

Upgrade slurmctld
.................

The upgrading steps for the slurmctld_ host are:

1. Change the timeout values in slurm.conf_ to::

     SlurmctldTimeout=3600
     SlurmdTimeout=3600 

   and copy ``/etc/slurm/slurm.conf`` to all nodes (not needed in configless_ Slurm_ clusters).
   Then reconfigure the running daemons and test the timeout and ``StateSaveLocation`` values::

     scontrol reconfigure
     scontrol show config | grep Timeout
     scontrol show config | grep StateSaveLocation

2. Stop the slurmctld_ service::

     systemctl stop slurmctld

3. Make a backup copy of the ``StateSaveLocation`` (check your configuration first) ``/var/spool/slurmctld`` directory:

     * Check the size of the ``StateSaveLocation`` and the backup destination to ensure there is sufficient disk space::

         du -sm /var/spool/slurmctld/
         df -h $HOME

     * Then make a tar-ball backup file::

         tar cf $HOME/var.spool.slurmctld.tar /var/spool/slurmctld/*

     * Make sure the contents of the tar-ball file look correct::

         less $HOME/var.spool.slurmctld.tar

4. Upgrade the RPMs, for example::

     export VER=26.05.6
     dnf update slurm*$VER-*.rpm

5. Enable and restart the slurmctld_ service::

     systemctl enable slurmctld
     systemctl restart slurmctld

6. Check the cluster nodes' health using ``sinfo`` and check for any
   ``Nodes ... not responding`` errors in ``slurmctld.log``.
   It may be necessary to restart all the ``slurmd`` on all nodes,
   for example, using the clush_ command (see the :ref:`SLURM` page about ClusterShell_)::

     clush -ba systemctl restart slurmd

7. Restore the previous timeout values in slurm.conf_ (item 1.).

Note: The compute nodes should be upgraded at your earliest convenience.

Upgrade slurmd on nodes
.......................

First determine which Slurm_ version the nodes are running,
for example, using the clush_ command (see the :ref:`SLURM` page about ClusterShell_)::

  clush -bg <partition> slurmd -V

The **quick and usually OK procedure** would be to simply update the RPMs (here: version 26.05.6 on all nodes::

  clush -bw <nodelist> 'dnf -y update /some/path/slurm*26.05.6*.rpm'

This would automatically restart and enable slurmd_ on the nodes without any loss of running batch jobs.

For the compute nodes running slurmd_ the **safe procedure** could be:

1. Drain all desired compute nodes in a <nodelist>::

     scontrol update NodeName=<nodelist> State=draining Reason="Upgrading slurmd"

   Nodes will change from the *DRAINING* to the *DRAINED* state as the jobs are completed.
   Check which nodes have become *DRAINED*::

     sinfo -t drained

2. Stop the slurmd_ daemons on compute nodes::

     clush -bw <nodelist> systemctl stop slurmd

3. Update the RPMs (here: version 26.05.6 on nodes::

     clush -bw <nodelist> 'dnf -y update /some/path/slurm*26.05.6*.rpm'

   and make sure to install also the new ``slurm-slurmd`` and ``slurm-contribs`` packages.

   Now enable the slurmd_ service::

     clush -bw <nodelist> systemctl enable slurmd

4. For restarting slurmd_ there are two alternatives:

   a. Restart slurmd_ or simply reboot the nodes in the *DRAINED* state::

        clush -bw <nodelist> systemctl daemon-reload
        clush -bw <nodelist> systemctl restart slurmd
          or simply reboot:
        clush -bw <nodelist> shutdown -r now

   b. Reboot the nodes automatically as they become idle using the **RebootProgram** as configured in slurm.conf_, see the scontrol_ **reboot** option and explanation in the man-page::

        scontrol reboot [ASAP] [NodeList]

5. Return upgraded nodes to the IDLE state::

     scontrol update NodeName=<nodelist> State=resume 

Finally, double-check the timeout values in slurm.conf_, for example::

     SlurmctldTimeout=600
     SlurmdTimeout=300 

and copy ``/etc/slurm/slurm.conf`` to all nodes (not needed in configless_ Slurm_ clusters).
Make a ``scontrol reconfigure`` if any changes were made.

**Optional:**
On the compute nodes, only, you may consider installing the Slurm_ implementation of the pmi libraries::

  Optional: dnf install slurm-libpmi-$VER*rpm

However, it is recommended to install in stead the OpenPMIx_ libraries as described in `Optional prerequisites <Optional_prerequisites_>`__.

Upgrade the login nodes
..........................

As the final step (or at least after the ``slurmctld`` has been upgraded),
your cluster's login nodes must be upgraded, for example::

  export VER=26.05.6
  dnf update slurm*$VER-*.rpm

Login nodes should have the RPMs described in the `Installing RPMs <Installing_RPMs_>`__ section above.

Migrate the slurmctld service to another server
=================================================

It may be required to migrate the slurmctld_ service to another server, for example,
when a major OS version update is needed, or when the server must be migrated to another hardware.

From Slurm_ 23.11 and later, migrating the slurmctld_ service is quite easy,
and **does not** require to stop all running jobs,
since a major improvement is stated in the
`Release notes <https://github.com/SchedMD/slurm/blob/3dc79bd2eb1471b199159d2265618c6579f365c8/RELEASE_NOTES#L58>`_:

* *Update slurmstepd processes with current SlurmctldHost settings, allowing for controller changes without draining all compute jobs.*

This change allows slurmstepd_ to receive an updated ``SlurmctldHost`` setting so that running jobs will report back to the new controller when they finish.
See the `Slurm publications`_ presentation ``Slurm 23.02, 23.11, and Beyond`` by Tim Wickberg, SchedMD.
Notice, however, that slurmd_ ignores any changes in slurm.conf_ or the DNS `SRV record`_ (i.e., when running a :ref:`configless-slurm-setup`):

* When slurmd_ is started, it caches its configuration files as is discussed in `ticket 20462`_.

* Therefore it is required to restart slurmd_ on all compute notes after modifying slurm.conf_ and the DNS `SRV record`_ (if applicable).

The slurmctld_ migration process for Slurm_ 23.11 and later does **not** require to stop all running jobs,
and the details are discussed in `ticket 20070`_ .

We have successfully performed a slurmctld_ migration following this procedure:

1. On the old ``SlurmctldHost`` server change the timeout values in slurm.conf_ to a high value::

     SlurmctldTimeout=3600
     SlurmdTimeout=3600 

   and make an ``scontrol reconfigure``.

2. Stop and disable the slurmctld_ service on the old ``SlurmctldHost`` server::

     <old-server>: systemctl stop slurmctld
     <old-server>: systemctl disable slurmctld

3. Copy all Slurm_ configuration files ``/etc/slurm/*.conf`` from the old server to the **new** ``SlurmctldHost`` server.
   Also make sure the Slurm_ logfile directory exists and has correct ownership (see :ref:`configure-slurm-logging`)::

     mkdir -pv /var/log/slurm
     touch /var/log/slurm/slurmctld.log
     chown -R slurm.slurm /var/log/slurm

4. In configless_ Slurm_ clusters update the DNS `SRV record`_, see :ref:`configless-slurm-setup`

5. Migrate slurmctld_ to new machine:
   Make a tar-ball copy or rsync_ the ``StateSaveLocation`` directory (typically ``/var/spool/slurmctld``)
   to the new server, for example::

     <old-server>: $ rsync -aq /var/spool/slurmctld/ <new-server>:/var/spool/slurmctld/

   Make sure the permissions allow the *SlurmUser* to read and write the folder!

6. **Remember** to update slurm.conf_ with the new ``SlurmctldHost`` name,
   and remember to update the login nodes as well!

7. Start and enable the slurmctld_ service on the new server::

     systemctl start slurmctld
     systemctl enable slurmctld

8. As discussed in `ticket 20462`_ it is necessary to restart slurmd_ on **all compute nodes**
   so they can pick up the new ``SlurmctldHost`` value in slurm.conf_.
   For example, use the clush_ command (see the :ref:`SLURM` page about ClusterShell_)::

     clush -ba systemctl restart slurmd

9. When everything is working correctly, restore the timeout values in slurm.conf_ to their defaults, for example::

     SlurmctldTimeout=600
     SlurmdTimeout=300 

   and make a ``scontrol reconfigure``.

If **not** using :ref:`configless-slurm-setup` you must distribute slurm.conf_ manually to all nodes in step 4.

.. _SRV record: https://en.wikipedia.org/wiki/SRV_record
.. _slurmstepd: https://slurm.schedmd.com/slurmstepd.html
.. _ticket 20070: https://support.schedmd.com/show_bug.cgi?id=20070
.. _ticket 20462: https://support.schedmd.com/show_bug.cgi?id=20462
.. _rsync: https://en.wikipedia.org/wiki/Rsync

Migrate slurmctld version <= 23.02
------------------------------------

In Slurm_ 23.02 and older, changes to ``SlurmctldHost`` are not possible while jobs are running on the system.
Therefore you have to **stop all running jobs**, for example by making a :ref:`resource_reservation`.
Read the FAQ `How should I relocate the primary or backup controller? <https://slurm.schedmd.com/faq.html#controller>`_ with the procedure:

* Stop all Slurm_ daemons.
* Modify the ``SlurmctldHost`` values in the slurm.conf_ file.
* Distribute the updated slurm.conf_ file to all nodes.
  When using :ref:`configless-slurm-setup` see the section above.
* Copy the ``StateSaveLocation`` directory to the new host and make sure the permissions allow the SlurmUser to read and write it.
* Restart all Slurm_ daemons.

Log file rotation
=================

The Slurm_ log files may be stored in the ``/var/log/slurm`` directory, and they may grow rapidly on a busy system.
Especially the ``slurmctld.log`` file on the controller machine may grow very large.

Therefore you probably want to configure logrotate_ to administer your log files.
On RHEL Linux and clones the logrotate_ configuration files are in the ``/etc/logrotate.d/`` directory.

Manual configuration of logging is required because the SchedMD_ RPM files do not contain the logrotate setup, see `ticket 3904`_, `ticket 2215`_, and `ticket 4393`_.
See also the section *LOGGING* at the end of the slurm.conf_ page with an example logrotate script.

First install the relevant RPM::

  dnf install logrotate

Create the following script ``/etc/logrotate.d/slurm`` which will rotate and compress the slurmctld_ log file on a weekly basis::

  /var/log/slurm/*.log {
        compress
        missingok
        nocopytruncate
        nodelaycompress
        nomail
        notifempty
        noolddir
        rotate 5
        sharedscripts
        size=5M
        create 640 slurm root
        postrotate
                pkill -x --signal SIGUSR2 slurmctld
                pkill -x --signal SIGUSR2 slurmd
                pkill -x --signal SIGUSR2 slurmdbd
                exit 0
        endscript
  }

.. warning::

   Do **not** run ``scontrol reconfig`` or restart slurmctld_ to rotate the log files, since this will incur a huge overhead.

See the NEWS_ file for changes related to SIGUSR2_ in Slurm_ 17.11.0pre2::

  Modify all daemons to re-open log files on receipt of SIGUSR2 signal. This is much than using SIGHUP to re-read the configuration file and rebuild various tables.

.. _logrotate: https://github.com/logrotate/logrotate
.. _ticket 3402: https://support.schedmd.com/show_bug.cgi?id=3402
.. _ticket 3904: https://support.schedmd.com/show_bug.cgi?id=3904
.. _ticket 2215: https://support.schedmd.com/show_bug.cgi?id=2215
.. _ticket 4393: https://support.schedmd.com/show_bug.cgi?id=4393
.. _ticket 9264: https://support.schedmd.com/show_bug.cgi?id=9264
.. _NEWS: https://github.com/SchedMD/slurm/blob/master/NEWS
.. _SIGUSR2: https://www.gnu.org/software/libc/manual/html_node/Miscellaneous-Signals.html
