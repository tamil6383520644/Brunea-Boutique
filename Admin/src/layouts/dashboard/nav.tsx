import type { Theme, SxProps, Breakpoint } from "@mui/material/styles";

import { Fragment, useEffect } from "react";
import { varAlpha } from "minimal-shared/utils";

import Box from "@mui/material/Box";
import ListItem from "@mui/material/ListItem";
import { useTheme } from "@mui/material/styles";
import ListSubheader from "@mui/material/ListSubheader";
import ListItemButton from "@mui/material/ListItemButton";
import Drawer, { drawerClasses } from "@mui/material/Drawer";

import { usePathname } from "src/routes/hooks";
import { RouterLink } from "src/routes/components";

import Logo from "src/assets/images/logo-2.png";

import { Scrollbar } from "src/components/scrollbar";

import type { NavItem } from "../nav-config-dashboard";

// ----------------------------------------------------------------------

export type NavContentProps = {
  data: NavItem[];
  slots?: {
    topArea?: React.ReactNode;
    bottomArea?: React.ReactNode;
  };
  sx?: SxProps<Theme>;
};

export function NavDesktop({
  sx,
  data,
  slots,
  layoutQuery,
}: NavContentProps & { layoutQuery: Breakpoint }) {
  const theme = useTheme();

  return (
    <Box
      sx={{
        pt: 2.5,
        px: 2.5,
        top: 0,
        left: 0,
        height: 1,
        display: "none",
        position: "fixed",
        flexDirection: "column",
        zIndex: "var(--layout-nav-zIndex)",
        width: "var(--layout-nav-vertical-width)",
        borderRight: `1px solid ${varAlpha(theme.vars.palette.grey["500Channel"], 0.12)}`,
        [theme.breakpoints.up(layoutQuery)]: {
          display: "flex",
        },
        ...sx,
      }}
    >
      <NavContent data={data} slots={slots} />
    </Box>
  );
}

// ----------------------------------------------------------------------

export function NavMobile({
  sx,
  data,
  open,
  slots,
  onClose,
}: NavContentProps & { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    if (open) {
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      sx={{
        [`& .${drawerClasses.paper}`]: {
          pt: 2.5,
          px: 2.5,
          overflow: "unset",
          width: "var(--layout-nav-mobile-width)",
          ...sx,
        },
      }}
    >
      <NavContent data={data} slots={slots} />
    </Drawer>
  );
}

// ----------------------------------------------------------------------

export function NavContent({ data, slots, sx }: NavContentProps) {
  const pathname = usePathname();

  return (
    <>
      <Box
        component={RouterLink}
        href="/"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          mb: -1,
          textDecoration: "none",
        }}
      >
        <Box
          component="img"
          src={Logo}
          alt="Company Logo"
          sx={{
            display: "block",
            width: "auto",
            height: 60,
            maxWidth: "100%",
            objectFit: "contain",
          }}
        />
      </Box>

      {slots?.topArea}

      <Box sx={{ mb: 3 }} />

      <Scrollbar fillContent>
        <Box
          component="nav"
          sx={[
            {
              display: "flex",
              flex: "1 1 auto",
              flexDirection: "column",
            },
            ...(Array.isArray(sx) ? sx : [sx]),
          ]}
        >
          <Box
            component="ul"
            sx={{
              gap: 0.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {data.map((item, index) => {
              // Detail pages (e.g. /orders/123) keep their list's menu item highlighted.
              const isActived =
                item.path === "/"
                  ? pathname === "/"
                  : pathname === item.path ||
                    pathname.startsWith(`${item.path}/`);
              const showGroup =
                !!item.group && item.group !== data[index - 1]?.group;

              return (
                <Fragment key={item.title}>
                  {showGroup && (
                    <ListSubheader
                      disableSticky
                      disableGutters
                      sx={{
                        pl: 2,
                        pt: 2,
                        pb: 0.5,
                        lineHeight: 1.5,
                        typography: "overline",
                        fontSize: 11,
                        color: "text.disabled",
                        bgcolor: "transparent",
                      }}
                    >
                      {item.group}
                    </ListSubheader>
                  )}
                  <ListItem disableGutters disablePadding>
                    <ListItemButton
                      disableGutters
                      component={RouterLink}
                      href={item.path}
                      sx={[
                        (theme) => ({
                          pl: 2,
                          py: 1,
                          gap: 2,
                          pr: 1.5,
                          borderRadius: 0.75,
                          typography: "body2",
                          fontWeight: "fontWeightMedium",
                          color: theme.vars.palette.text.secondary,
                          minHeight: 44,
                          ...(isActived && {
                            fontWeight: "fontWeightSemiBold",
                            color: theme.vars.palette.primary.main,
                            bgcolor: varAlpha(
                              theme.vars.palette.primary.mainChannel,
                              0.08,
                            ),
                            "&:hover": {
                              bgcolor: varAlpha(
                                theme.vars.palette.primary.mainChannel,
                                0.16,
                              ),
                            },
                          }),
                        }),
                      ]}
                    >
                      <Box component="span" sx={{ width: 24, height: 24 }}>
                        {item.icon}
                      </Box>

                      <Box component="span" sx={{ flexGrow: 1 }}>
                        {item.title}
                      </Box>

                      {item.info && item.info}
                    </ListItemButton>
                  </ListItem>
                </Fragment>
              );
            })}
          </Box>
        </Box>
      </Scrollbar>

      {slots?.bottomArea}
    </>
  );
}
